// Zeichnet ein Bild der Welt:
//   1. Umgebung (Boden, Bäume, Gebäude) – fertiges Bild, wird nur kopiert (backdrop.ts)
//   2. Bewegtes. Steht etwas Festes davor, wird es noch einmal darüber gezeichnet, damit die Verdeckung stimmt.
//   3. Beschriftungen, Partikel und Hinweise (overlay.ts)
import { get2d, type Context } from '../../canvas/shapes.ts';
import { PERFORMANCE } from '../config/performance.ts';
import { overlaps, type Box } from '../geometry.ts';
import type { ParticleSystem } from '../simulation/particles.ts';
import type { WorldState } from '../state.ts';
import { Backdrop } from './backdrop.ts';
import { GroundLayer } from './ground-layer.ts';
import { MovingItems } from './moving-items.ts';
import { Overlay } from './overlay.ts';
import type { SceneInfo, SceneItem } from './scene.ts';
import { Scenery } from './scenery.ts';
import { SpriteCache } from './sprite-cache.ts';
import type { Viewport } from './viewport.ts';

/** Auch knapp außerhalb liegende Dinge zeichnen: Hohe Gebäude ragen von unten ins Bild. */
const VIEW_ROOM = { side: 80, bottom: 260 };

export class Renderer {
    readonly ground: GroundLayer;
    private readonly c: Context;
    private readonly canvas: HTMLCanvasElement;
    private readonly state: WorldState;
    private readonly viewport: Viewport;
    private readonly info: () => SceneInfo;
    private readonly sprites: SpriteCache;
    private readonly scenery: Scenery;
    private readonly backdrop: Backdrop;
    private readonly movingItems: MovingItems;
    private readonly overlay: Overlay;

    constructor(canvas: HTMLCanvasElement, state: WorldState, viewport: Viewport, particles: ParticleSystem, info: () => SceneInfo) {
        const { palette, hasTouch } = info();
        this.canvas = canvas;
        this.c = get2d(canvas);
        this.state = state;
        this.viewport = viewport;
        this.info = info;
        this.ground = new GroundLayer(palette, hasTouch ? PERFORMANCE.groundResolutionTouch : PERFORMANCE.groundResolutionDesktop);
        this.sprites = new SpriteCache(viewport);
        this.scenery = new Scenery(state, this.sprites, info);
        this.backdrop = new Backdrop(state, viewport, this.ground, this.scenery);
        this.movingItems = new MovingItems(state, this.scenery, this.sprites);
        this.overlay = new Overlay(state, viewport, this.sprites, particles);
        this.resize();
    }

    /** Übernimmt Fenstergröße und Pixeldichte aus dem Viewport. */
    resize(): void {
        const { canvas, viewport } = this;
        canvas.width = Math.round(viewport.cssWidth * viewport.pixelRatio);
        canvas.height = Math.round(viewport.cssHeight * viewport.pixelRatio);
        canvas.style.width = `${viewport.cssWidth}px`;
        canvas.style.height = `${viewport.cssHeight}px`;
        this.backdrop.invalidate();
    }

    /** Schilder haben sich geändert (Sprache, Firmenname, GitHub-Aktivität). */
    refreshSigns(): void {
        this.backdrop.invalidate();
    }

    /** Beschriftungen stecken auch in den Sprites, etwa unter den Skill-Sternen. */
    refreshText(): void {
        this.sprites.clear();
        this.backdrop.invalidate();
    }

    /** Tag oder Nacht: alles einmal neu zeichnen */
    refreshPalette(): void {
        this.ground.setPalette(this.info().palette);
        this.refreshText();
    }

    render(): void {
        const { c, viewport } = this;
        const { x, y } = this.state.camera;
        const { scale } = viewport;
        const info = this.info();
        const visible: Box = [x, y, x + viewport.width, y + viewport.height];
        const view: Box = [x - VIEW_ROOM.side, y - VIEW_ROOM.side, visible[2] + VIEW_ROOM.side, visible[3] + VIEW_ROOM.bottom];
        const [left, top] = [Math.round(x * scale), Math.round(y * scale)];
        const isInView = ({ box }: SceneItem) => overlaps(box, view);

        c.setTransform(1, 0, 0, 1, 0, 0);
        this.backdrop.draw(c, visible, left, top, info.palette);
        c.setTransform(scale, 0, 0, scale, -left, -top);
        const onGround = this.movingItems.onGround(info, viewport.zoom).filter(isInView);
        const standing = this.movingItems.standing(info).filter(isInView);
        for (const item of onGround) item.draw(c);
        const upright = [...standing, ...this.findCovering(standing, onGround, view)].sort((a, b) => a.depth - b.depth);
        for (const item of upright) item.draw(c);
        this.overlay.draw(c, view, info);
    }

    /** Feste Dinge, die vor Bewegtem stehen – und alles, was wiederum vor ihnen steht */
    private findCovering(standing: readonly SceneItem[], onGround: readonly SceneItem[], view: Box): Set<SceneItem> {
        const candidates = this.scenery.visibleIn(view);
        const isInFront = (item: SceneItem, other: SceneItem) => item.depth > other.depth && overlaps(item.box, other.box);
        const covering = new Set(
            candidates.filter(
                (item) => onGround.some(({ box }) => overlaps(item.box, box)) || standing.some((other) => isInFront(item, other))
            )
        );
        // Ein Set nimmt beim Durchlaufen neue Einträge auf – so zieht jede Verdeckung die nächste nach.
        for (const item of covering) for (const candidate of candidates) if (isInFront(candidate, item)) covering.add(candidate);
        return covering;
    }

    /** Letztes Bild einmal weichzeichnen – günstiger als eine CSS-Unschärfe, die ständig neu berechnet wird. */
    blur(): void {
        const { c, canvas, viewport } = this;
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.filter = `blur(${PERFORMANCE.coverBlurPx * viewport.pixelRatio}px) saturate(1.1)`;
        c.drawImage(canvas, 0, 0);
        c.restore();
    }
}
