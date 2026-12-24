// Bildtakt für alle Leinwände. Jedes Bild nennt selbst die Pause bis zum nächsten; dazwischen schläft die Schleife,
// und der Prozessor des Besuchers hat nichts zu tun.

/** Etwas früher aufwachen, damit der Takt nicht um ein Bild verrutscht */
const EARLY_MS = 12;
const DEFAULT_MAX_STEP_S = 0.05;

/** Zeichnet ein Bild und liefert die Pause bis zum nächsten in Millisekunden, null = anhalten. */
export type DrawFrame = (now: number, dt: number) => number | null;

export class FrameScheduler {
    private readonly draw: DrawFrame;
    private readonly maxStep: number;
    private request = 0;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private last = 0;

    /** maxStep: längster Zeitschritt in Sekunden, damit nach einer Pause nichts springt */
    constructor(draw: DrawFrame, maxStep = DEFAULT_MAX_STEP_S) {
        this.draw = draw;
        this.maxStep = maxStep;
    }

    /** Beim nächsten Bild des Monitors zeichnen */
    wake(): void {
        clearTimeout(this.timer);
        if (!this.request) this.request = requestAnimationFrame(this.frame);
    }

    stop(): void {
        clearTimeout(this.timer);
        cancelAnimationFrame(this.request);
        this.request = 0;
        this.last = 0;
    }

    private readonly frame = (now: number): void => {
        this.request = 0;
        const dt = this.last ? Math.min(this.maxStep, (now - this.last) / 1000) : 0;
        this.last = now;
        const pause = this.draw(now, dt);
        if (pause === null) return;
        if (pause <= EARLY_MS) this.wake();
        else this.timer = setTimeout(() => this.wake(), pause - EARLY_MS);
    };
}
