// Gemeinsame Formen für alles, was auf eine Leinwand gezeichnet wird (Welt, Minispiele, Projekt-Viertel, Finale).
import { TAU } from '#domain/math.ts';

export type Context = CanvasRenderingContext2D;
export type Paint = string | CanvasGradient | CanvasPattern;
export type Coordinates = readonly [x: number, y: number];

export const FONT = 'Outfit, system-ui, sans-serif';
export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const MIN_RADIUS = 0.1;

/** Rechteck mit runden Ecken als Pfad */
export function roundedRect(c: Context, x: number, y: number, width: number, height: number, radius: number | number[]): void {
    c.beginPath();
    c.roundRect(x, y, width, height, radius);
}

export function ellipse(c: Context, x: number, y: number, radiusX: number, radiusY: number, rotation = 0): void {
    c.beginPath();
    c.ellipse(x, y, Math.max(MIN_RADIUS, radiusX), Math.max(MIN_RADIUS, radiusY), rotation, 0, TAU);
}

export function starPath(c: Context, x: number, y: number, outer: number, inner: number, points = 5, rotation = -Math.PI / 2): void {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 ? inner : outer;
        const angle = rotation + (i * Math.PI) / points;
        c.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    c.closePath();
}

/** Leinwand im Speicher samt Zeichenkontext */
export function createLayer(width: number, height: number): { canvas: HTMLCanvasElement; context: Context } {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    return { canvas, context: get2d(canvas) };
}

export function get2d(canvas: HTMLCanvasElement): Context {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D wird nicht unterstützt');
    return context;
}

// ---- Form und Füllung in einem Schritt
export function fillRect(c: Context, color: Paint, x: number, y: number, width: number, height: number): void {
    c.fillStyle = color;
    c.fillRect(x, y, width, height);
}

export function fillRoundedRect(
    c: Context,
    color: Paint,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number | number[]
): void {
    c.fillStyle = color;
    roundedRect(c, x, y, width, height, radius);
    c.fill();
}

export function fillEllipse(c: Context, color: Paint, x: number, y: number, radiusX: number, radiusY: number, rotation = 0): void {
    c.fillStyle = color;
    ellipse(c, x, y, radiusX, radiusY, rotation);
    c.fill();
}

export function fillStar(
    c: Context,
    color: Paint,
    x: number,
    y: number,
    outer: number,
    inner: number,
    points?: number,
    rotation?: number
): void {
    c.fillStyle = color;
    starPath(c, x, y, outer, inner, points, rotation);
    c.fill();
}

/** Zentrierter Text */
export function signText(c: Context, text: string, x: number, y: number, size: number, color = '#fff', weight = 700): void {
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, x, y);
}

export function setStroke(c: Context, color: Paint, width: number): void {
    c.strokeStyle = color;
    c.lineWidth = width;
}

/** Linienzug in der aktuellen Strichfarbe */
export function strokeLine(c: Context, ...points: Coordinates[]): void {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
}

export function fillPolygon(c: Context, color: Paint, ...points: Coordinates[]): void {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
}
