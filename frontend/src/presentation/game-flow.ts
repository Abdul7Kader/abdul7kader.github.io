// Ablauf des Besuchs: verbindet Spielwelt, Spielstand und Dialoge. Enthält keine Darstellung.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import { CHAPTER_COUNT, discoveredCount, isLocked, nextChapter } from '#domain/progress/progress.ts';
import type { DialogId, DialogParams } from '#application/dialogs.ts';
import type { Services } from '#application/services.ts';
import { createStore, type ReadableStore } from '#application/store.ts';
import { createWorld, type World } from './world/world.ts';

const BUBBLE_MS = { robotGreeting: 5600, playerGreeting: 3800, locked: 4200, idleHint: 5200, dance: 4500 };
const DELAY_MS = {
    robotGreeting: 700,
    playerGreeting: 6600,
    allDiscovered: 400,
    collector: 300,
    backstage: 4800,
    hintAfterFirstMove: 2500,
    walkAfterDialog: 200,
    idleHint: 22_000
};
const LOCK_MESSAGE_GAP_MS = 2500;
const GOLDEN_TOAST_MS = 4200;
const CONFETTI = { firstVisit: 60, collector: 120 };

export interface GameFlow {
    start: () => void;
    /** Steuerungshinweis unten im Bild, bis sich die Spielfigur bewegt */
    controlsHint: ReadableStore<boolean>;
    openStation: (chapter: ChapterId, options?: { showFacts?: boolean }) => void;
    /** Schließt das Kapitel; mit walkTo läuft die Spielfigur danach weiter. */
    closeStation: (walkTo?: ChapterId | null) => void;
    /** Merkt das Kapitel als entdeckt und feiert den ersten Besuch. */
    discover: (chapter: ChapterId) => void;
    /** Schließt alle Dialoge und läuft zum Kapitel. */
    walkTo: (chapter: ChapterId) => void;
    walkToNext: () => void;
    open: <K extends DialogId>(dialog: K, params: DialogParams[K]) => void;
    close: (dialog: DialogId) => void;
    enterNearby: () => void;
    foundAllSkills: () => boolean;
    /** Meldet das laufende Minispiel an (null = keines mehr). */
    registerGame: (finish: (() => void) | null) => void;
    /** Beendet das laufende Minispiel vorzeitig (für die Tests). */
    finishGame: () => void;
}

export function createGameFlow(services: Services): { flow: GameFlow; world: World } {
    const { device, dialogs, i18n, notifications, progress, resume, sound } = services;
    const controlsHint = createStore(false);
    const text = () => i18n.get().t;
    let celebrateAllDiscovered = false;
    let lastLockMessage = -Infinity;
    let finishRunningGame: (() => void) | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;

    const world = createWorld({
        services,
        onEnterChapter: (chapter) => flow.openStation(chapter),
        onLockedChapter: sayLocked,
        onFirstMove: () => {
            setTimeout(() => controlsHint.set(false), DELAY_MS.hintAfterFirstMove);
        },
        onSkillCollected(collected, total) {
            sound.play('coin');
            progress.collectSkills(collected);
            if (collected.length === total) setTimeout(celebrateCollector, DELAY_MS.collector);
            restartIdleHint();
        }
    });

    function sayLocked(): void {
        const now = performance.now();
        if (now - lastLockMessage < LOCK_MESSAGE_GAP_MS) return;
        lastLockMessage = now;
        sound.play('bad');
        world.sayRobot(
            text()('robot.locked', { total: CHAPTER_COUNT, n: CHAPTER_COUNT - discoveredCount(progress.get()) }),
            BUBBLE_MS.locked
        );
    }

    function celebrateCollector(): void {
        const t = text();
        notifications.show({
            icon: 'star',
            kicker: t('toast.collector'),
            title: t('toast.collectorTitle', { n: world.skillCount }),
            golden: true,
            durationMs: GOLDEN_TOAST_MS
        });
        world.throwConfetti(CONFETTI.collector);
        world.celebrate();
        world.sayRobot(t('robot.dance'), BUBBLE_MS.dance);
        sound.play('fanfare');
        setTimeout(() => {
            if (!dialogs.top()) dialogs.open('backstage', {});
        }, DELAY_MS.backstage);
    }

    function announceAllDiscovered(): void {
        const t = text();
        notifications.show({
            icon: 'trophy',
            kicker: t('toast.allDone'),
            title: t('toast.allDoneTitle'),
            golden: true,
            durationMs: GOLDEN_TOAST_MS
        });
        world.celebrate();
        sound.play('fanfare');
    }

    /** Sanfte Hilfe, wenn länger nichts passiert */
    function restartIdleHint(): void {
        clearTimeout(idleTimer);
        if (!progress.get().started) return;
        idleTimer = setTimeout(() => {
            if (!dialogs.top() && nextChapter(progress.get()))
                world.sayRobot(text()(device.hasTouch ? 'robot.idleTouch' : 'robot.idleKeys'), BUBBLE_MS.idleHint);
            restartIdleHint();
        }, DELAY_MS.idleHint);
    }

    const flow: GameFlow = {
        controlsHint,
        start() {
            if (progress.get().started) return;
            const discovered = discoveredCount(progress.get());
            progress.start();
            world.begin();
            sound.unlock();
            sound.play('whoosh');
            controlsHint.set(true);
            const t = text();
            const { firstName } = resume.get(i18n.get().language).resume;
            const greeting = discovered ? t('robot.welcomeBack', { n: discovered }) : t('robot.welcome', { name: firstName });
            setTimeout(() => world.sayRobot(greeting, BUBBLE_MS.robotGreeting), DELAY_MS.robotGreeting);
            if (!discovered) setTimeout(() => world.sayPlayer(t('robot.playerHello'), BUBBLE_MS.playerGreeting), DELAY_MS.playerGreeting);
            restartIdleHint();
        },
        openStation(chapter, { showFacts } = {}) {
            if (isLocked(progress.get(), chapter)) {
                sayLocked();
                return;
            }
            dialogs.open('station', { chapter, showFacts });
            sound.play('open');
        },
        closeStation(walkTo) {
            dialogs.close('station');
            if (celebrateAllDiscovered) {
                celebrateAllDiscovered = false;
                setTimeout(announceAllDiscovered, DELAY_MS.allDiscovered);
            }
            restartIdleHint();
            if (walkTo) setTimeout(() => world.walkToChapter(walkTo), DELAY_MS.walkAfterDialog);
        },
        discover(chapter) {
            if (progress.get().visited.has(chapter)) return;
            if (progress.visit(chapter).completedAll) celebrateAllDiscovered = true;
            sound.play('badge');
            world.throwConfetti(CONFETTI.firstVisit);
        },
        walkTo(chapter) {
            for (const { id } of dialogs.get()) dialogs.close(id);
            setTimeout(() => world.walkToChapter(chapter), DELAY_MS.walkAfterDialog);
        },
        walkToNext() {
            const next = nextChapter(progress.get());
            if (!next) return;
            sound.play('click');
            world.walkToChapter(next);
        },
        open(dialog, params) {
            dialogs.open(dialog, params);
            sound.play('open');
        },
        close: (dialog) => (dialog === 'station' ? flow.closeStation() : dialogs.close(dialog)),
        enterNearby() {
            const nearby = world.nearbyChapter.get();
            if (!nearby) return;
            sound.play('click');
            world.enterChapter(nearby);
        },
        registerGame(finish) {
            finishRunningGame = finish;
        },
        finishGame: () => finishRunningGame?.(),
        foundAllSkills: () => world.skillCount > 0 && progress.get().collectedSkills.length >= world.skillCount
    };

    for (const input of ['keydown', 'pointerdown']) window.addEventListener(input, restartIdleHint, { passive: true });
    return { flow, world };
}
