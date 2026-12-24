// Taktgeber der Welt. Zeichnet nur so oft wie nötig:
//   verdeckt → gar nicht · nichts los → 15 · Vorschau → 24 · Bewegung → jedes Bild des Monitors
// Zwischen seltenen Bildern schläft die Schleife; der Prozessor des Besuchers hat dann Pause.
import { PERFORMANCE } from './config/performance.ts';

export type Pace = 'stopped' | 'idle' | 'preview' | 'smooth';

const FRAME_GAP_MS: Record<Exclude<Pace, 'stopped'>, number> = { idle: 1000 / PERFORMANCE.idleFps, preview: 1000 / PERFORMANCE.previewFps, smooth: 0 };
const MAX_STEP_S = 0.05;
/** Ein Bild früher aufwachen, damit der Takt nicht verrutscht */
const EARLY_MS = 12;
const AVERAGE_WEIGHT = 0.05;

interface FrameLoopOptions {
    pace: () => Pace;
    /** dt = Sekunden seit dem letzten Bild (höchstens 0,05) */
    draw: (now: number, dt: number) => void;
    /** Trotz Bewegung dauerhaft zu langsam */
    onOverload: () => void;
}

export class FrameLoop {
    frameCount = 0;
    private readonly options: FrameLoopOptions;
    private request = 0;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private lastFrame = 0;
    private lastSmoothFrame = 0;
    private averageGap = 0;
    private measured = 0;

    constructor(options: FrameLoopOptions) {
        this.options = options;
    }

    /** Sofort (weiter-)zeichnen, etwa nach einer Eingabe oder wenn ein Dialog schließt */
    wake(): void {
        clearTimeout(this.timer);
        if (!this.request) this.request = requestAnimationFrame(this.frame);
    }

    private readonly frame = (now: number): void => {
        this.request = 0;
        const dt = Math.min(MAX_STEP_S, (now - this.lastFrame) / 1000);
        this.lastFrame = now;
        this.frameCount++;
        this.options.draw(now, dt);
        this.scheduleNext(now);
    };

    private scheduleNext(now: number): void {
        const pace = this.options.pace();
        if (pace === 'smooth') this.watchLoad(now);
        else this.lastSmoothFrame = 0;
        if (pace === 'stopped') return;
        const pause = FRAME_GAP_MS[pace] - EARLY_MS;
        if (pause <= 0) this.wake();
        else this.timer = setTimeout(() => this.wake(), pause);
    }

    private watchLoad(now: number): void {
        const gap = now - this.lastSmoothFrame;
        const isFirst = this.lastSmoothFrame === 0;
        this.lastSmoothFrame = now;
        if (isFirst) return;
        this.averageGap = this.averageGap ? this.averageGap + (gap - this.averageGap) * AVERAGE_WEIGHT : gap;
        if (++this.measured <= PERFORMANCE.measuredFrames || this.averageGap <= PERFORMANCE.slowFrameMs) return;
        this.measured = 0;
        this.averageGap = 0;
        this.options.onOverload();
    }
}
