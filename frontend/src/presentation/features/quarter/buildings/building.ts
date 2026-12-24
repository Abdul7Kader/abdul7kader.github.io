// Gemeinsame Bausteine der Gebäude in der Draufsicht (Dach von oben, darunter ein schmaler Streifen Vorderfront).
// Der Ursprung (0, 0) ist die linke obere Ecke des Grundstücks.
import { TAU } from '#domain/math.ts';
import type { Translator } from '#application/i18n/translator.ts';
import { FONT, fillEllipse, fillRect, fillRoundedRect, setStroke, signText, strokeLine, type Context } from '../../../canvas/shapes.ts';
import type { Area } from '../layout.ts';

export interface QuarterBuilding {
    /** Grundfläche: hier kann niemand durchlaufen, hier entstehen Baugrube und Gerüst */
    footprint: Area;
    /** Grundstück aus Sand statt Wiese */
    onSand?: boolean;
    /** Fertiges Gebäude samt Hof (unbewegt) */
    paint: (c: Context, t: Translator) => void;
    /** Bewegte Kleinigkeiten */
    animate?: (c: Context, time: number) => void;
    /** Leuchtendes; wird nach der Abdunklung gezeichnet und bleibt deshalb nachts hell */
    lights?: (c: Context, time: number, isNight: boolean) => void;
    /** Was schon vor dem Bau auf dem Grundstück steht */
    prepare?: (c: Context) => void;
}

export const GLASS = '#9fd4f5';
const SHADOW = 'rgba(0,0,0,0.16)';

export function drawCar(c: Context, x: number, y: number, angle: number, color: string, isLearner = false): void {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    fillRoundedRect(c, 'rgba(0,0,0,0.18)', -15, -7, 32, 17, 6);
    fillRoundedRect(c, color, -16, -9, 32, 18, 6);
    fillRoundedRect(c, '#bfe3ff', 4, -7, 7, 14, 2);
    fillRoundedRect(c, 'rgba(20,30,50,0.55)', -11, -7, 5, 14, 2);
    if (isLearner) {
        fillRoundedRect(c, '#fff', -5, -5, 9, 10, 2);
        signText(c, 'L', -0.5, 0.5, 8, '#d00000', 900);
    }
    c.restore();
}

/** Mensch von oben: Schultern und Kopf */
export function drawVisitor(c: Context, x: number, y: number, color: string): void {
    fillEllipse(c, SHADOW, x + 1.5, y + 2, 6, 4);
    fillEllipse(c, color, x, y, 6, 4.2);
    fillEllipse(c, '#3a2a20', x, y - 0.5, 3, 3);
}

export function drawTree(c: Context, x: number, y: number, radius: number): void {
    fillEllipse(c, SHADOW, x + 4, y + 5, radius, radius * 0.85);
    fillEllipse(c, '#3f9b4a', x, y, radius, radius);
    fillEllipse(c, 'rgba(255,255,255,0.16)', x - radius * 0.3, y - radius * 0.3, radius * 0.45, radius * 0.45);
}

/** Satteldach mit First */
export function drawGableRoof(c: Context, { x, y, width, height }: Area, light: string, dark: string): void {
    fillRect(c, light, x, y, width, height / 2);
    fillRect(c, dark, x, y + height / 2, width, height / 2);
    setStroke(c, 'rgba(0,0,0,0.12)', 1);
    for (let tile = x + 10; tile < x + width; tile += 10) strokeLine(c, [tile, y], [tile, y + height]);
    fillRect(c, 'rgba(0,0,0,0.25)', x, y + height / 2 - 1.5, width, 3);
}

/** Vorderfront mit Tür in der Mitte und je drei Fenstern daneben */
export function drawFacade(c: Context, { x, y, width, height }: Area, colors: { wall: string; door: string; window: string }): void {
    const windowGap = (width / 2 - 26) / 3;
    fillRect(c, colors.wall, x, y, width, height);
    fillRect(c, 'rgba(0,0,0,0.12)', x, y, width, 3);
    for (const start of [x + 6, x + width / 2 + 20]) {
        for (let i = 0; i < 3; i++) fillRoundedRect(c, colors.window, start + (i + 0.2) * windowGap, y + 7, windowGap * 0.6, 9, 2);
    }
    fillRoundedRect(c, colors.door, x + width / 2 - 9, y + 5, 18, height - 5, [4, 4, 0, 0]);
}

export function drawAwning(c: Context, { x, y, width, height }: Area, stripes: number, colors: readonly [string, string]): void {
    const stripe = width / stripes;
    for (let i = 0; i < stripes; i++) fillRect(c, colors[i % 2 ? 1 : 0], x + i * stripe, y, stripe, height);
}

export function drawRoofSign(
    c: Context,
    text: string,
    x: number,
    y: number,
    size: number,
    background = '#1f2a44',
    color = '#ffd166'
): void {
    c.font = `800 ${size}px ${FONT}`;
    const width = c.measureText(text).width + 16;
    fillRoundedRect(c, background, x - width / 2, y - size * 0.85, width, size * 1.7, 5);
    signText(c, text, x, y + 0.5, size, color, 800);
}

/** Lichtkegel; rgba = Farbe in der Mitte */
export function drawGlow(c: Context, x: number, y: number, radius: number, rgba: string): void {
    const glow = c.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, rgba);
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    fillRect(c, glow, x - radius, y - radius, radius * 2, radius * 2);
}

export const onCircle = (index: number, count: number): number => (index / count) * TAU;
