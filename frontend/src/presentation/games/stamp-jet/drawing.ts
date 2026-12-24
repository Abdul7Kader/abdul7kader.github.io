import { TAU } from '#domain/math.ts';
import { ellipse, fillEllipse, fillPolygon, fillRect, fillRoundedRect, setStroke, type Context } from '../../canvas/shapes.ts';
import { GOLD } from '../engine/colors.ts';
import type { Field } from '../engine/field.ts';
import { drawText } from '../engine/text.ts';

const MAX_NAME_LENGTH = 10;
const TRAY = { left: 28, gap: 25, radius: 11 };

export interface Cloud {
    x: number;
    y: number;
    size: number;
    isFar: boolean;
}
export interface Stamp {
    x: number;
    name: string;
    hue: number;
    rotation: number;
    radius: number;
}

/** Anfangsbuchstaben statt Flagge */
const initials = (name: string): string => name.slice(0, 2).toUpperCase();

export function drawCloud(c: Context, { x, y, size }: Cloud, alpha: number): void {
    const color = `rgba(255,255,255,${alpha})`;
    fillEllipse(c, color, x, y, 44 * size, 17 * size);
    fillEllipse(c, color, x + 20 * size, y - 11 * size, 26 * size, 16 * size);
    fillEllipse(c, color, x - 18 * size, y - 6 * size, 20 * size, 13 * size);
}

interface Hills {
    scroll: number;
    offset: number;
    amplitude: number;
    base: number;
    color: string;
}
export function drawHills(c: Context, { width, height }: Field, { scroll, offset, amplitude, base, color }: Hills): void {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, height);
    for (let x = 0; x <= width + 10; x += 10) {
        c.lineTo(x, base - Math.sin((x + scroll) * 0.012 + offset) * amplitude - Math.sin((x + scroll) * 0.031) * amplitude * 0.35);
    }
    c.lineTo(width, height);
    c.fill();
}

/** spin: 1 → 0, eine volle Drehung nach einem Blitz */
export function drawPlane(
    c: Context,
    { x, y, velocity, invulnerable }: { x: number; y: number; velocity: number; invulnerable: number },
    spin: number
): void {
    c.save();
    c.translate(x, y);
    c.rotate(velocity * 0.0013 + (spin > 0 ? (1 - spin) * TAU : 0));
    if (invulnerable > 0 && Math.floor(invulnerable * 12) % 2) c.globalAlpha = 0.45;
    fillEllipse(c, 'rgba(0,0,0,0.12)', 4, 26, 40, 5);
    fillRoundedRect(c, '#fff', -46, -11, 94, 22, 11);
    fillRect(c, '#3a86ff', -40, 1, 82, 4);
    fillPolygon(c, '#ff8a3d', [-46, -8], [-32, -8], [-42, -32], [-54, -32]);
    fillPolygon(c, '#d7e3f0', [-10, 3], [14, 3], [-4, 26], [-22, 26]);
    for (let i = 0; i < 6; i++) fillEllipse(c, '#9ad1ff', -24 + i * 9, -4, 2.6, 2.6);
    fillRoundedRect(c, '#1b2a4a', 34, -7, 10, 7, 3);
    c.restore();
}

export function drawStamp(c: Context, { x, name, hue, rotation, radius: scaledRadius }: Stamp, y: number, scale: number): void {
    const radius = scaledRadius / scale;
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(scale, scale);
    fillEllipse(c, '#fff', 0, 0, radius, radius);
    setStroke(c, `hsl(${hue},70%,45%)`, 3);
    c.setLineDash([5, 4]);
    ellipse(c, 0, 0, radius - 4, radius - 4);
    c.stroke();
    c.setLineDash([]);
    drawText(c, initials(name), 0, -3, 16, `hsl(${hue},70%,40%)`);
    drawText(c, name.length > MAX_NAME_LENGTH ? `${name.slice(0, MAX_NAME_LENGTH - 1)}.` : name, 0, 14, 8.5, `hsl(${hue},70%,35%)`);
    c.restore();
}

/** Die Ankunft in Deutschland */
export function drawHome(c: Context, x: number, y: number, radius: number, name: string, clock: number): void {
    const scale = 1 + Math.sin(clock * 5) * 0.05;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    fillEllipse(c, 'rgba(255,209,102,0.35)', 0, 0, 54, 54);
    fillEllipse(c, '#fff', 0, 0, radius, radius);
    setStroke(c, '#ff7a3d', 4);
    ellipse(c, 0, 0, radius - 5, radius - 5);
    c.stroke();
    drawText(c, '2014', 0, -7, 22, '#c2410c');
    drawText(c, name, 0, 13, 10, '#c2410c');
    c.restore();
}

export function drawPassport(c: Context, x: number, y: number, clock: number): void {
    const scale = 1 + Math.sin(clock * 6) * 0.06;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    fillEllipse(c, 'rgba(255,209,102,0.35)', 0, 0, 36, 36);
    fillRoundedRect(c, '#8c1c3a', -16, -21, 32, 42, 4);
    setStroke(c, GOLD, 2);
    ellipse(c, 0, -3, 8, 8);
    c.stroke();
    fillRect(c, GOLD, -9, 10, 18, 2.5);
    c.restore();
}

export function drawStorm(c: Context, x: number, y: number, isFlashing: boolean): void {
    const cloud = isFlashing ? '#7d8597' : '#5c6475';
    fillEllipse(c, cloud, x, y, 40, 19);
    fillEllipse(c, cloud, x - 14, y - 13, 22, 16);
    fillEllipse(c, cloud, x + 14, y - 16, 25, 18);
    c.save();
    c.translate(x, y);
    fillPolygon(c, isFlashing ? '#fff59d' : GOLD, [-2, 8], [10, 8], [2, 22], [12, 22], [-6, 44], [-1, 27], [-10, 27]);
    c.restore();
}

/** Die zuletzt gesammelten Stempel am unteren Rand */
export function drawTray(c: Context, stamps: readonly Stamp[], y: number): void {
    stamps.forEach(({ name, hue }, index) => {
        const x = TRAY.left + index * TRAY.gap;
        fillEllipse(c, 'rgba(255,255,255,0.92)', x, y, TRAY.radius, TRAY.radius);
        setStroke(c, `hsl(${hue},70%,45%)`, 2);
        ellipse(c, x, y, TRAY.radius - 2, TRAY.radius - 2);
        c.stroke();
        drawText(c, initials(name), x, y + 0.5, 9, `hsl(${hue},70%,35%)`);
    });
}
