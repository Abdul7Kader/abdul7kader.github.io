// Rustfall: Raffinerie in der Wüste
import { ellipse, fillEllipse, fillRect, fillRoundedRect, setStroke, signText, strokeLine, type Context } from '../../../canvas/shapes.ts';
import { drawGlow, type QuarterBuilding } from './building.ts';

const TANKS = [
    { x: 80, y: 76, radius: 40, color: '#c46a3a' },
    { x: 112, y: 146, radius: 26, color: '#a85a32' },
    { x: 166, y: 56, radius: 30, color: '#b5602f' }
];
const TOWER = { x: 236, y: 74, radius: 22 };
const FLARE = { x: 262, y: 146 };

function drawPipes(c: Context): void {
    c.save();
    c.lineCap = 'round';
    setStroke(c, '#5a5f6b', 6);
    strokeLine(c, [84, 74], [166, 74], [166, 140], [250, 140]);
    strokeLine(c, [166, 74], [236, 74]);
    setStroke(c, '#7b818d', 2);
    strokeLine(c, [84, 74], [166, 74]);
    c.restore();
}

function drawTank(c: Context, { x, y, radius, color }: (typeof TANKS)[number]): void {
    fillEllipse(c, 'rgba(0,0,0,0.2)', x + 5, y + 6, radius, radius);
    fillEllipse(c, color, x, y, radius, radius);
    setStroke(c, '#d9824f', 3);
    ellipse(c, x, y, radius - 5, radius - 5);
    c.stroke();
    fillEllipse(c, 'rgba(0,0,0,0.22)', x, y, 6, 6);
    setStroke(c, 'rgba(60,30,10,0.35)', 1);
    strokeLine(c, [x - radius * 0.6, y - radius * 0.2], [x + radius * 0.3, y + radius * 0.5]);
}

function drawTower(c: Context): void {
    const { x, y, radius } = TOWER;
    fillEllipse(c, 'rgba(0,0,0,0.2)', x + 6, y + 7, radius, radius);
    fillEllipse(c, '#9c6644', x, y, radius, radius);
    setStroke(c, '#6f4a32', 2);
    for (const platform of [16, 10]) {
        ellipse(c, x, y, platform, platform);
        c.stroke();
    }
    fillRect(c, '#4b5563', x + 18, y - 3, 14, 6);
}

function drawWreck(c: Context): void {
    c.save();
    c.translate(60, 200);
    c.rotate(0.4);
    fillRoundedRect(c, '#8b5a3c', -16, -9, 32, 18, 5);
    fillRoundedRect(c, '#5c3a26', -8, -6, 14, 12, 2);
    c.restore();
}

export const refinery: QuarterBuilding = {
    onSand: true,
    footprint: { x: 26, y: 22, width: 270, height: 150 },
    paint(c) {
        drawPipes(c);
        for (const tank of TANKS) drawTank(c, tank);
        drawTower(c);
        fillEllipse(c, '#8a8f99', FLARE.x, FLARE.y, 9, 9);
        fillEllipse(c, '#b5482b', FLARE.x, FLARE.y, 5, 5);
        signText(c, 'RUSTFALL', 196, 196, 13, '#7a3b12', 900);
        drawWreck(c);
    },
    lights(c, time) {
        const flicker = 1 + Math.sin(time * 9) * 0.2 + Math.sin(time * 23) * 0.08;
        drawGlow(c, FLARE.x, FLARE.y, 30 * flicker, 'rgba(255,160,40,0.45)');
        fillEllipse(c, '#ff9f1c', FLARE.x, FLARE.y, 7 * flicker, 7 * flicker);
        fillEllipse(c, '#ffd166', FLARE.x, FLARE.y, 3.5, 3.5);
    }
};
