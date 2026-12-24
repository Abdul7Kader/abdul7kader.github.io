// Eingaben in der Welt: Tastatur (WASD/Pfeile, E/Enter), Maus (Klick = hinlaufen) und Touch (Ziehen = Joystick, Tippen = hinlaufen).
import type { Point } from '#domain/math.ts';

/** Ab dieser Strecke wird aus einem Tippen ein Ziehen */
const DRAG_START_PX = 14;
const JOYSTICK = { rangePx: 52, knobTravelPx: 40 };
const ENTER_KEYS = ['e', 'Enter', ' '];
const DIRECTIONS: Record<string, Point> = {
    ArrowUp: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    d: { x: 1, y: 0 }
};

export interface WorldElements {
    canvas: HTMLCanvasElement;
    bubbles: HTMLElement;
    joystick: HTMLElement;
    knob: HTMLElement;
}

interface InputHandlers {
    isActive: () => boolean;
    onActivity: () => void;
    onEnter: () => void;
    onTap: (screen: Point) => void;
    /** Meldet, ob unter dem Mauszeiger etwas Anklickbares liegt */
    onHover: (screen: Point) => boolean;
}

const keyName = ({ key }: KeyboardEvent): string => (key.length === 1 ? key.toLowerCase() : key);
const positionOf = (event: PointerEvent): Point => ({ x: event.clientX, y: event.clientY });

export class WorldInput {
    private readonly pressedKeys = new Set<string>();
    private joystick: Point | null = null;
    private press: { start: Point; pointerId: number } | null = null;
    private readonly elements: WorldElements;
    private readonly handlers: InputHandlers;

    constructor(elements: WorldElements, handlers: InputHandlers) {
        this.elements = elements;
        this.handlers = handlers;
        const { canvas } = elements;
        window.addEventListener('keydown', (event) => this.onKeyDown(event));
        window.addEventListener('keyup', (event) => this.pressedKeys.delete(keyName(event)));
        window.addEventListener('blur', () => this.release());
        canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
        canvas.addEventListener('pointermove', (event) => this.onPointerMove(event));
        canvas.addEventListener('pointerup', (event) => this.onPointerUp(event));
        canvas.addEventListener('pointercancel', () => this.release());
    }

    /** Gewünschte Laufrichtung, Länge 0 (steht) bis 1 (volles Tempo) */
    get steering(): Point {
        if (this.joystick) return this.joystick;
        const keys = [...this.pressedKeys].map((key) => DIRECTIONS[key]);
        const x = Math.sign(keys.reduce((sum, direction) => sum + (direction?.x ?? 0), 0));
        const y = Math.sign(keys.reduce((sum, direction) => sum + (direction?.y ?? 0), 0));
        return { x, y };
    }

    get isSteering(): boolean {
        return this.joystick !== null || this.pressedKeys.size > 0;
    }

    /** Alles loslassen, etwa wenn ein Dialog aufgeht */
    release(): void {
        this.pressedKeys.clear();
        this.joystick = null;
        this.press = null;
        this.elements.joystick.classList.add('hidden');
        this.elements.knob.style.transform = '';
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (!this.handlers.isActive() || event.ctrlKey || event.metaKey || event.altKey) return;
        const key = keyName(event);
        const isOnButton = event.target instanceof Element && event.target.closest('button, a') !== null;
        if (DIRECTIONS[key]) {
            event.preventDefault();
            this.pressedKeys.add(key);
        } else if (ENTER_KEYS.includes(key) && !isOnButton) {
            event.preventDefault();
            this.handlers.onEnter();
        }
        this.handlers.onActivity();
    }

    private onPointerDown(event: PointerEvent): void {
        if (!this.handlers.isActive()) return;
        this.press = { start: positionOf(event), pointerId: event.pointerId };
        this.elements.canvas.setPointerCapture(event.pointerId);
        this.handlers.onActivity();
    }

    private onPointerMove(event: PointerEvent): void {
        const position = positionOf(event);
        if (event.pointerType === 'mouse') {
            if (!this.press) this.elements.canvas.style.cursor = this.handlers.onHover(position) ? 'pointer' : 'default';
            return;
        }
        if (this.press?.pointerId !== event.pointerId) return;
        const { start } = this.press;
        const dx = position.x - start.x;
        const dy = position.y - start.y;
        const length = Math.hypot(dx, dy);
        if (!this.joystick) {
            if (length <= DRAG_START_PX) return;
            this.showJoystick(start);
        }
        const strength = Math.min(length, JOYSTICK.rangePx) / JOYSTICK.rangePx;
        this.joystick = length ? { x: (dx / length) * strength, y: (dy / length) * strength } : { x: 0, y: 0 };
        this.elements.knob.style.transform = `translate(${this.joystick.x * JOYSTICK.knobTravelPx}px, ${this.joystick.y * JOYSTICK.knobTravelPx}px)`;
        this.handlers.onActivity();
    }

    private onPointerUp(event: PointerEvent): void {
        if (this.press?.pointerId !== event.pointerId) return;
        const isTap = this.joystick === null;
        this.release();
        if (isTap && this.handlers.isActive()) this.handlers.onTap(positionOf(event));
    }

    private showJoystick({ x, y }: Point): void {
        const { style, classList } = this.elements.joystick;
        style.left = `${x}px`;
        style.top = `${y}px`;
        classList.remove('hidden');
    }
}
