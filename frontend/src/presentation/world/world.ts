// Die begehbare Welt: verbindet Zustand, Simulation, Eingaben und Zeichnen zu einer kleinen Schnittstelle nach außen.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import { recentLevels } from '#domain/activity-levels.ts';
import { distance, type Point } from '#domain/math.ts';
import { allDiscovered, isLocked, nextChapter } from '#domain/progress/progress.ts';
import type { Services } from '#application/services.ts';
import { createStore, type ReadableStore } from '#application/store.ts';
import { populateWorld } from './build-world.ts';
import { DOOR_REACH, MINIMAP_SNAP, SKILL_STARS, WORLD } from './config/layout.ts';
import { WORLD_PALETTES } from './config/palette.ts';
import { PERFORMANCE } from './config/performance.ts';
import { FrameLoop, type Pace } from './frame-loop.ts';
import { buildingEdges } from './geometry.ts';
import { WorldInput, type WorldElements } from './input.ts';
import { Renderer } from './rendering/renderer.ts';
import type { SceneInfo } from './rendering/scene.ts';
import { Viewport } from './rendering/viewport.ts';
import { startDance, updateAmbience } from './simulation/ambience.ts';
import { centerOn, updateCamera } from './simulation/camera.ts';
import { createCollisionTest } from './simulation/collision.ts';
import { ParticleSystem } from './simulation/particles.ts';
import { createPathfinder, type Pathfinder } from './simulation/pathfinding.ts';
import { stopWalking, updatePlayer } from './simulation/player.ts';
import { updateResidents } from './simulation/residents.ts';
import { SpeechBubbles } from './speech-bubbles.ts';
import { ACTIVITY_WEEKS } from './sprites/buildings/lab.ts';
import { FONT } from '../canvas/shapes.ts';
import { createState, type Station } from './state.ts';

const FACT_BUBBLE_MS = 4200;
const FIREWORK_BELOW_PLAYER = 160;
/** Ein durchscheinendes Gebäude blendet je Bild um diese Anteile ein und aus. */
const FADE = { in: 0.12, out: 0.08, side: 24, front: 4 };
/** Unsichtbare Zone um ein Gebäude, in der ein Klick es ansteuert */
const HIT_AREA = { side: 10, above: 60, below: 40 };
const AT_THE_DOOR = 60;
const SIGN_FONT = `700 16px ${FONT}`;

export interface WorldOptions {
    services: Services;
    onEnterChapter: (chapter: ChapterId) => void;
    onLockedChapter: () => void;
    onFirstMove: () => void;
    onSkillCollected: (collected: string[], total: number) => void;
}

export interface World {
    /** Startet die Welt in den Elementen der Seite. */
    mount: (elements: WorldElements) => void;
    /** Beendet die Vorschau; ab jetzt steuert der Besucher. */
    begin: () => void;
    sayRobot: (text: string, durationMs: number) => void;
    sayPlayer: (text: string, durationMs: number) => void;
    throwConfetti: (count: number) => void;
    /** Feuerwerk über der Spielfigur, der Roboter tanzt */
    celebrate: () => void;
    walkToChapter: (chapter: ChapterId) => void;
    /** Läuft zu einem Punkt der Welt oder zum Kapitel, das dort in der Nähe steht (Minimap). */
    walkNear: (point: Point) => void;
    placePlayerAt: (chapter: ChapterId) => void;
    enterChapter: (chapter: ChapterId) => void;
    /** Kapitel, vor dessen Tür die Spielfigur steht */
    nearbyChapter: ReadableStore<ChapterId | null>;
    /** Zahl der Skill-Sterne in der Welt */
    skillCount: number;
    stations: readonly Station[];
    player: Readonly<Point>;
    /** Sichtbarer Ausschnitt */
    getView: () => Point & { width: number; height: number };
    getGround: () => HTMLCanvasElement | null;
    getFrameCount: () => number;
}

export function createWorld({ services, onEnterChapter, onLockedChapter, onFirstMove, onSkillCollected }: WorldOptions): World {
    const { activity, device, dialogs, i18n, progress, resume, theme } = services;
    const state = createState();
    const particles = new ParticleSystem();
    const viewport = new Viewport();
    const isBlocked = createCollisionTest(state);
    const nearbyChapter = createStore<ChapterId | null>(null);
    const loop = new FrameLoop({
        pace: choosePace,
        draw: drawFrame,
        onOverload: () => {
            viewport.reduceQuality();
            renderer?.resize();
        }
    });
    const content = () => resume.get(i18n.get().language);

    let renderer: Renderer | undefined;
    let input: WorldInput | undefined;
    let bubbles: SpeechBubbles | undefined;
    let findPath: Pathfinder | undefined;
    let activityLevels: readonly number[] = [];
    let isCameraMoving = false;
    let lastCameraMove = 0;
    let awakeUntil = 0;
    let hasMoved = false;
    /** Nach dem Verlassen öffnet sich ein Kapitel erst wieder, wenn die Figur einmal weggegangen ist. */
    let doorToIgnore: ChapterId | null = null;

    populateWorld(state, { skills: content().profile.skillNames, collectedSkills: progress.get().collectedSkills }, isBlocked);
    updateTitles();

    const stationOf = (chapter: ChapterId | null) => state.stations.find(({ id }) => id === chapter) ?? null;
    const isPlayable = () => !state.isPreview && !state.isCovered;

    function updateTitles(): void {
        const { stations } = content().resume;
        for (const station of state.stations) station.title = stations[station.id].title;
    }

    // ------------------------------------------------------------------ Bildfolge
    function wake(durationMs: number = PERFORMANCE.wakeMs): void {
        awakeUntil = performance.now() + durationMs;
        loop.wake();
    }

    function choosePace(): Pace {
        if (state.isCovered) return 'stopped';
        if (state.isPreview) return 'preview';
        const isBusy = [state.player.moving, state.player.path, input?.isSteering, particles.isLively, isCameraMoving].some(Boolean);
        return isBusy || performance.now() < awakeUntil ? 'smooth' : 'idle';
    }

    function drawFrame(now: number, dt: number): void {
        if (!renderer) return;
        if (!state.isCovered) simulate(dt);
        if (isCameraMoving) lastCameraMove = now;
        const isTravelling = !state.isCovered && now - lastCameraMove < PERFORMANCE.motionSettleMs;
        if (viewport.setMoving(isTravelling)) renderer.resize();
        renderer.render();
        if (state.isCovered) renderer.blur();
    }

    function describeScene(): SceneInfo {
        const { language, t } = i18n.get();
        const current = progress.get();
        return {
            t,
            activityLevels,
            company: current.company,
            signVersion: `${language}|${current.company}|${activityLevels.join('')}`,
            palette: WORLD_PALETTES[theme.get()],
            nextStation: stationOf(nextChapter(current)),
            nearbyStation: stationOf(nearbyChapter.get()),
            isVisited: (chapter) => current.visited.has(chapter),
            isLocked: (chapter) => isLocked(current, chapter),
            hasTouch: device.hasTouch,
            still: device.prefersReducedMotion
        };
    }

    // ------------------------------------------------------------------ Simulation
    function simulate(dt: number): void {
        state.time += dt;
        isCameraMoving = updateCamera(state, viewport, dt);
        const steering = isPlayable() && input ? input.steering : { x: 0, y: 0 };
        if (steering.x || steering.y) markFirstMove();
        updatePlayer(state.player, steering, dt, { isBlocked, particles, onArrive: enterChapter });
        updateFades();
        if (!state.isPreview) {
            updateNearbyStation();
            collectSkillStars();
        }
        updateResidents(state, dt, isBlocked, content().resume.facts, (resident, text) => say(resident, text, FACT_BUBBLE_MS));
        updateAmbience(state, dt, particles, allDiscovered(progress.get()));
        particles.update(dt);
        bubbles?.update(state.time, toScreen);
    }

    /** Gebäude werden durchscheinend, wenn die Spielfigur dahinter steht. */
    function updateFades(): void {
        const { x, y } = state.player;
        for (const station of state.stations) {
            const { roofTop } = buildingEdges(station);
            const isBehind =
                y < station.base + FADE.front && y > roofTop && x > station.x - FADE.side && x < station.x + station.width + FADE.side;
            station.fade = isBehind ? Math.min(1, station.fade + FADE.in) : Math.max(0, station.fade - FADE.out);
        }
    }

    function updateNearbyStation(): void {
        const { player } = state;
        const nearby = state.stations.find(({ door }) => distance(player.x, player.y, door.x, door.y) < DOOR_REACH)?.id ?? null;
        if (nearby !== nearbyChapter.get()) nearbyChapter.set(nearby);
        if (!nearby) doorToIgnore = null;
        // Beim ersten Mal öffnet sich das Kapitel von selbst, danach nur noch auf Wunsch.
        else if (nearby !== doorToIgnore && !player.path && !progress.get().visited.has(nearby)) enterChapter(nearby);
    }

    function collectSkillStars(): void {
        const { player, skillStars } = state;
        for (const star of skillStars) {
            if (star.collected || distance(player.x, player.y - 10, star.x, star.y) >= SKILL_STARS.pickupRadius) continue;
            star.collected = true;
            particles.collect(star, `+ ${star.label}`);
            onSkillCollected(
                skillStars.filter(({ collected }) => collected).map(({ label }) => label),
                skillStars.length
            );
        }
    }

    // ------------------------------------------------------------------ Befehle
    function markFirstMove(): void {
        if (hasMoved) return;
        hasMoved = true;
        onFirstMove();
    }

    function enterChapter(chapter: ChapterId): void {
        if (!isPlayable()) return;
        stopWalking(state.player);
        input?.release();
        doorToIgnore = chapter;
        if (isLocked(progress.get(), chapter)) onLockedChapter();
        else onEnterChapter(chapter);
    }

    function walkAlong(target: Point, marker: Point, destination: ChapterId | null): void {
        const path = findPath?.(state.player, target);
        if (!path) return;
        markFirstMove();
        Object.assign(state.player, { path, destination, stuckFrames: 0 });
        particles.ring(marker);
        wake();
    }

    function walkToChapter(chapter: ChapterId): void {
        const station = stationOf(chapter);
        if (!station) return;
        const { door } = station;
        if (distance(state.player.x, state.player.y, door.x, door.y) < AT_THE_DOOR) enterChapter(chapter);
        else walkAlong({ x: door.x, y: door.y + 6 }, door, chapter);
    }

    function walkToPoint(point: Point): void {
        const station = stationAt(point);
        if (station) walkToChapter(station.id);
        else walkAlong(point, point, null);
    }

    function stationAt({ x, y }: Point): Station | null {
        const isHit = (station: Station) =>
            x > station.x - HIT_AREA.side &&
            x < station.x + station.width + HIT_AREA.side &&
            y > buildingEdges(station).roofTop - HIT_AREA.above &&
            y < station.base + HIT_AREA.below;
        return state.stations.find(isHit) ?? null;
    }

    function say(speaker: Point, text: string, durationMs: number): void {
        if (!isPlayable()) return;
        bubbles?.say(speaker, text, state.time + durationMs / 1000);
        wake();
    }

    // ------------------------------------------------------------------ Bildschirm ↔ Welt
    const toScreen = ({ x, y }: Point): Point => ({ x: (x - state.camera.x) * viewport.zoom, y: (y - state.camera.y) * viewport.zoom });
    const toWorld = ({ x, y }: Point): Point => ({ x: x / viewport.zoom + state.camera.x, y: y / viewport.zoom + state.camera.y });

    // ------------------------------------------------------------------ Reaktion auf Änderungen von außen
    function refreshSigns(): void {
        renderer?.refreshSigns();
        loop.wake();
    }
    function followServices(): void {
        dialogs.subscribe((open) => {
            state.isCovered = open.length > 0;
            if (state.isCovered) input?.release();
            wake();
        });
        i18n.subscribe(() => {
            updateTitles();
            refreshSigns();
        });
        progress.subscribe(refreshSigns);
        theme.subscribe(() => {
            renderer?.refreshPalette();
            loop.wake();
        });
        void activity.load().then((report) => {
            if (!report) return;
            activityLevels = recentLevels(report.days, ACTIVITY_WEEKS);
            refreshSigns();
        });
        // Bis die Schrift da ist, zeichnet die Leinwand mit einer Ersatzschrift.
        void document.fonts.load(SIGN_FONT).then(() => {
            renderer?.refreshText();
            loop.wake();
        });
        window.addEventListener('resize', () => {
            viewport.measure();
            renderer?.resize();
            wake();
        });
    }

    return {
        mount(elements) {
            state.isCovered = dialogs.get().length > 0;
            Object.assign(state.camera, centerOn({ x: WORLD.width / 2, y: WORLD.height / 2 }, viewport));
            renderer = new Renderer(elements.canvas, state, viewport, particles, describeScene);
            bubbles = new SpeechBubbles(elements.bubbles);
            findPath = createPathfinder(isBlocked);
            input = new WorldInput(elements, {
                isActive: isPlayable,
                onActivity: () => wake(),
                onEnter: () => {
                    const chapter = nearbyChapter.get();
                    if (chapter) enterChapter(chapter);
                },
                onTap: (screen) => walkToPoint(toWorld(screen)),
                onHover(screen) {
                    const station = isPlayable() ? stationAt(toWorld(screen)) : null;
                    if (station !== state.hoveredStation) wake();
                    state.hoveredStation = station;
                    return station !== null;
                }
            });
            followServices();
            wake();
        },
        begin() {
            state.isPreview = false;
            wake();
        },
        sayRobot: (text, durationMs) => say(state.robot, text, durationMs),
        sayPlayer: (text, durationMs) => say(state.player, text, durationMs),
        throwConfetti(count) {
            particles.confetti({ x: state.player.x, y: state.player.y - 60 }, count);
        },
        celebrate() {
            particles.fireworks({ x: state.player.x, y: state.player.y + FIREWORK_BELOW_PLAYER });
            startDance(state);
            wake();
        },
        walkToChapter,
        walkNear(point) {
            const near = state.stations.find(
                (station) => distance(station.x + station.width / 2, station.base - station.height / 2, point.x, point.y) < MINIMAP_SNAP
            );
            if (near) walkToChapter(near.id);
            else walkToPoint(point);
        },
        placePlayerAt(chapter) {
            const station = stationOf(chapter);
            if (!station) return;
            Object.assign(state.player, { x: station.door.x, y: station.door.y + 20 });
            doorToIgnore = chapter;
        },
        enterChapter,
        nearbyChapter,
        skillCount: state.skillStars.length,
        stations: state.stations,
        player: state.player,
        getView: () => ({ ...state.camera, width: viewport.width, height: viewport.height }),
        getGround: () => renderer?.ground.image ?? null,
        getFrameCount: () => loop.frameCount
    };
}
