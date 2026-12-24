// Taktgeber der Welt. Zeichnet nur so oft wie nötig:
//   verdeckt → gar nicht · nichts los → 15 · Vorschau → 24 · Bewegung → jedes Bild des Monitors
import { FrameScheduler } from '../canvas/frame-scheduler.ts';
import { PERFORMANCE } from './config/performance.ts';

export type Pace = 'stopped' | 'idle' | 'preview' | 'smooth';

const PAUSE_MS: Record<Pace, number | null> = {
    stopped: null,
    idle: 1000 / PERFORMANCE.idleFps,
    preview: 1000 / PERFORMANCE.previewFps,
    smooth: 0
};
/** Gewicht des neuesten Bildes im gleitenden Mittel */
const AVERAGE_WEIGHT = 0.05;

interface FrameLoopOptions {
    pace: () => Pace;
    draw: (now: number, dt: number) => void;
    /** Trotz Bewegung dauerhaft zu langsam */
    onOverload: () => void;
}

export class FrameLoop {
    frameCount = 0;
    private readonly options: FrameLoopOptions;
    private readonly scheduler = new FrameScheduler((now, dt) => this.frame(now, dt));
    private lastSmoothFrame = 0;
    private averageGap = 0;
    private measured = 0;

    constructor(options: FrameLoopOptions) {
        this.options = options;
    }

    /** Sofort (weiter-)zeichnen, etwa nach einer Eingabe oder wenn ein Dialog schließt */
    wake(): void {
        this.scheduler.wake();
    }

    private frame(now: number, dt: number): number | null {
        this.frameCount++;
        this.options.draw(now, dt);
        const pace = this.options.pace();
        if (pace === 'smooth') this.watchLoad(now);
        else this.lastSmoothFrame = 0;
        return PAUSE_MS[pace];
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
