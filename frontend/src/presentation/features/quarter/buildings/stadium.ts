// Ultranisator: Fußballstadion mit Tribünen und Flutlicht
import { ellipse, fillEllipse, fillRect, fillRoundedRect, setStroke, strokeLine, type Context } from '../../../canvas/shapes.ts';
import { drawGlow, onCircle, type QuarterBuilding } from './building.ts';

const CENTER = { x: 160, y: 99 };
const STANDS = [
    { color: '#e63946', lineWidth: 14, radiusX: 120, radiusY: 68 },
    { color: '#f1f5f9', lineWidth: 2, radiusX: 129, radiusY: 75 },
    { color: '#b91c1c', lineWidth: 6, radiusX: 108, radiusY: 59 }
];
const FANS = { count: 90, colors: ['#ffffff', '#ffd166', '#1d4ed8', '#111827'], flatness: 0.57 };
const FIELD = { x: CENTER.x - 84, y: CENTER.y - 44, width: 168, height: 88, stripes: 8 };
const FLOODLIGHTS = [
    [34, 30],
    [286, 30],
    [34, 168],
    [286, 168]
] as const;

function drawFans(c: Context): void {
    for (let i = 0; i < FANS.count; i++) {
        const angle = onCircle(i, FANS.count);
        const radius = 116 + (i % 3) * 4;
        const color = FANS.colors[i % FANS.colors.length] ?? '#ffffff';
        fillRect(c, color, CENTER.x + Math.cos(angle) * radius - 1, CENTER.y + Math.sin(angle) * radius * FANS.flatness - 1, 2.2, 2.2);
    }
}

function drawField(c: Context): void {
    const { x, y, width, height, stripes } = FIELD;
    const right = x + width;
    const stripe = width / stripes;
    for (let i = 0; i < stripes; i++) fillRect(c, i % 2 ? '#3fae49' : '#38a043', x + i * stripe, y, stripe, height);
    setStroke(c, 'rgba(255,255,255,0.9)', 1.6);
    c.strokeRect(x + 4, y + 4, width - 8, height - 8);
    strokeLine(c, [CENTER.x, y + 4], [CENTER.x, y + height - 4]);
    ellipse(c, CENTER.x, CENTER.y, 13, 13);
    c.stroke();
    for (const penaltyArea of [x + 4, right - 26]) c.strokeRect(penaltyArea, CENTER.y - 20, 22, 40);
    for (const goal of [x + 1, right - 4]) fillRect(c, '#fff', goal, CENTER.y - 7, 3, 14);
}

export const stadium: QuarterBuilding = {
    footprint: { x: 20, y: 16, width: 280, height: 166 },
    paint(c) {
        fillEllipse(c, 'rgba(0,0,0,0.2)', CENTER.x + 6, CENTER.y + 8, 140, 83);
        fillEllipse(c, '#4b5563', CENTER.x, CENTER.y, 140, 83);
        for (const { color, lineWidth, radiusX, radiusY } of STANDS) {
            setStroke(c, color, lineWidth);
            ellipse(c, CENTER.x, CENTER.y, radiusX, radiusY);
            c.stroke();
        }
        drawFans(c);
        drawField(c);
        for (const [x, y] of FLOODLIGHTS) {
            fillRoundedRect(c, '#9ca3af', x - 6, y - 6, 12, 12, 2);
            fillRoundedRect(c, '#e5e7eb', x - 4, y - 4, 8, 8, 1);
        }
    },
    animate(c, time) {
        fillEllipse(c, '#fff', CENTER.x + Math.sin(time * 0.9) * 60, CENTER.y + Math.sin(time * 1.7) * 26, 2.6, 2.6);
    },
    lights(c, _time, isNight) {
        if (isNight) for (const [x, y] of FLOODLIGHTS) drawGlow(c, x, y, 70, 'rgba(255,250,210,0.32)');
    }
};
