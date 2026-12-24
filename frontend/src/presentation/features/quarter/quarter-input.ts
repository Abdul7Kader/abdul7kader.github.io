// Eingaben im Viertel: Pfeiltasten/WASD, Tippen (hinlaufen), Ziehen (Figur folgt), zwei Finger oder Strg+Rad (Zoom).
import type { Point } from '#domain/math.ts';
import type { QuarterView } from './quarter-view.ts';

const DRAG_START_PX = 6;
export const ZOOM_STEP = 1.3;
const WHEEL_ZOOM_STEP = 1.1;
const DIRECTIONS: Record<string, Point> = {
    ArrowLeft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    s: { x: 0, y: 1 }
};

const keyName = ({ key }: KeyboardEvent): string => (key.length === 1 ? key.toLowerCase() : key);
const positionOf = ({ clientX, clientY }: PointerEvent): Point => ({ x: clientX, y: clientY });

/** Verbindet die Leinwand mit der Ansicht. onSelect: Projekt gewählt (angetippt und erreicht) */
export function connectInput(canvas: HTMLCanvasElement, view: QuarterView, onSelect: (index: number) => void): void {
    const keys = new Set<string>();
    const pointers = new Map<number, Point>();
    let press: { start: Point; isDrag: boolean } | null = null;
    let fingerGap = 0;

    const measureFingerGap = () => {
        const [first, second] = [...pointers.values()];
        return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;
    };
    const updateSteering = () => {
        const pressed = [...keys].map((key) => DIRECTIONS[key] ?? { x: 0, y: 0 });
        view.steering = {
            x: Math.sign(pressed.reduce((sum, { x }) => sum + x, 0)),
            y: Math.sign(pressed.reduce((sum, { y }) => sum + y, 0))
        };
        view.wake();
    };

    canvas.addEventListener('keydown', (event) => {
        const key = keyName(event);
        if (DIRECTIONS[key]) {
            keys.add(key);
            updateSteering();
        } else if (key === '+') view.zoomBy(ZOOM_STEP);
        else if (key === '-') view.zoomBy(1 / ZOOM_STEP);
        else return;
        event.preventDefault();
    });
    canvas.addEventListener('keyup', (event) => {
        keys.delete(keyName(event));
        updateSteering();
    });
    canvas.addEventListener('blur', () => {
        keys.clear();
        updateSteering();
    });

    canvas.addEventListener('pointerdown', (event) => {
        pointers.set(event.pointerId, positionOf(event));
        canvas.setPointerCapture(event.pointerId);
        fingerGap = measureFingerGap();
        press = pointers.size === 1 ? { start: positionOf(event), isDrag: false } : null;
        if (!press) view.walker.release();
    });
    canvas.addEventListener('pointermove', (event) => {
        const position = positionOf(event);
        if (pointers.has(event.pointerId)) pointers.set(event.pointerId, position);
        if (pointers.size === 2) {
            const gap = measureFingerGap();
            if (fingerGap && gap) view.zoomBy(gap / fingerGap);
            fingerGap = gap;
        } else if (press) {
            press.isDrag ||= Math.hypot(position.x - press.start.x, position.y - press.start.y) > DRAG_START_PX;
            if (press.isDrag) view.walker.follow(view.toTown(position));
            view.wake();
        } else if (event.pointerType === 'mouse') view.hover(view.plotAt(view.toTown(position)));
    });
    const release = (event: PointerEvent) => {
        pointers.delete(event.pointerId);
        const isTap = press !== null && !press.isDrag && event.type === 'pointerup';
        press = null;
        view.walker.release();
        if (!isTap) return;
        const target = view.toTown(positionOf(event));
        const plot = view.plotAt(target);
        if (plot >= 0) view.walkToPlot(plot, () => onSelect(plot));
        else if (!view.isBlocked(target.x, target.y)) view.walkTo(target);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => view.hover(-1));
    canvas.addEventListener(
        'wheel',
        (event) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            view.zoomBy(event.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP);
        },
        { passive: false }
    );
}
