// Dunkelmodus der Spiele: Hintergründe werden abgedunkelt und bekommen Sterne und Mond; Spielobjekte bleiben hell.
import type { Point } from '#domain/math.ts';
import { fillEllipse, fillRect, type Context } from '../../canvas/shapes.ts';
import type { Field } from './field.ts';

const SHADE = 'rgb(118,132,190)';
const STARS = { count: 46, skyShare: 0.62, small: 1.6, large: 2.6 };
const MOON = { radius: 26, glowRadius: 52, color: '#f6f1dc', glow: 'rgba(246,241,220,0.16)', crater: 'rgba(170,165,140,0.35)' };
const CRATERS = [
    [-8, -6, 5],
    [7, 4, 6],
    [-3, 10, 3.5]
] as const;

export function shadeBackground(c: Context, { width, height }: Field): void {
    c.save();
    c.globalCompositeOperation = 'multiply';
    fillRect(c, SHADE, 0, 0, width, height);
    c.restore();
}

export function drawNightSky(c: Context, { width, height }: Field, moon?: Point): void {
    c.save();
    for (let i = 0; i < STARS.count; i++) {
        const size = i % 7 ? STARS.small : STARS.large;
        c.globalAlpha = 0.35 + (i % 5) * 0.12;
        fillRect(c, '#fff', (i * 131) % width, (i * 71) % (height * STARS.skyShare), size, size);
    }
    c.restore();
    if (!moon) return;
    fillEllipse(c, MOON.glow, moon.x, moon.y, MOON.glowRadius, MOON.glowRadius);
    fillEllipse(c, MOON.color, moon.x, moon.y, MOON.radius, MOON.radius);
    for (const [dx, dy, radius] of CRATERS) fillEllipse(c, MOON.crater, moon.x + dx, moon.y + dy, radius, radius);
}
