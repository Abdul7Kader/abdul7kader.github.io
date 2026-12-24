// Rest-IQ: Restaurant mit Terrasse und Sonnenschirmen
import { fillEllipse, fillRoundedRect, setStroke, strokeLine, type Context } from '../../../canvas/shapes.ts';
import { drawAwning, drawFacade, drawGableRoof, drawGlow, drawRoofSign, GLASS, onCircle, type QuarterBuilding } from './building.ts';

const RED = '#e63946';
const TABLES = [
    { x: 246, y: 74, hasParasol: true },
    { x: 282, y: 112, hasParasol: false },
    { x: 246, y: 150, hasParasol: true },
    { x: 282, y: 186, hasParasol: false }
];
const CHAIRS = [
    [-13, 0],
    [13, 0],
    [0, -13],
    [0, 13]
] as const;
const PARASOL = { radius: 17, segments: 8 };
const FLOWERS = ['#f472b6', '#facc15', '#fb7185', '#a78bfa'];

function drawParasol(c: Context, x: number, y: number): void {
    for (let i = 0; i < PARASOL.segments; i++) {
        c.fillStyle = i % 2 ? '#ffffff' : RED;
        c.beginPath();
        c.moveTo(x, y);
        c.arc(x, y, PARASOL.radius, onCircle(i, PARASOL.segments), onCircle(i + 1, PARASOL.segments));
        c.fill();
    }
}

function drawTerrace(c: Context): void {
    fillRoundedRect(c, '#c99a63', 220, 40, 86, 170, 6);
    setStroke(c, 'rgba(0,0,0,0.12)', 1);
    for (let y = 50; y < 210; y += 10) strokeLine(c, [220, y], [306, y]);
    for (const { x, y, hasParasol } of TABLES) {
        fillEllipse(c, '#f8fafc', x, y, 9, 9);
        for (const [dx, dy] of CHAIRS) fillEllipse(c, '#7c4a2a', x + dx, y + dy, 3.5, 3.5);
        if (hasParasol) drawParasol(c, x, y);
    }
}

export const restaurant: QuarterBuilding = {
    footprint: { x: 30, y: 30, width: 180, height: 132 },
    paint(c) {
        drawGableRoof(c, { x: 30, y: 30, width: 180, height: 108 }, '#c2693a', '#a6552d');
        fillRoundedRect(c, '#6b3a22', 170, 44, 16, 16, 2); // Schornstein
        drawRoofSign(c, 'REST-IQ', 110, 60, 12);
        drawAwning(c, { x: 34, y: 134, width: 172, height: 8 }, 9, [RED, '#ffffff']);
        drawFacade(c, { x: 30, y: 140, width: 180, height: 22 }, { wall: '#f4e3c3', door: '#5a2e19', window: GLASS });
        drawTerrace(c);
        for (const x of [60, 180]) {
            fillRoundedRect(c, '#6b4226', x - 22, 175, 44, 14, 4);
            FLOWERS.forEach((color, index) => fillEllipse(c, color, x - 15 + index * 10, 182, 3.5, 3.5));
        }
    },
    lights(c, _time, isNight) {
        if (!isNight) return;
        for (const { x, y } of TABLES) drawGlow(c, x, y, 22, 'rgba(255,200,110,0.4)');
        drawGlow(c, 120, 152, 40, 'rgba(255,214,120,0.32)');
    }
};
