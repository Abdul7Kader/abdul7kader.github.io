// Werkzeugverleih: Laden mit Markise, Werkzeugen im Hof und Parkplatz
import { fillEllipse, fillRect, fillRoundedRect, setStroke, strokeLine, type Context } from '../../../canvas/shapes.ts';
import { drawAwning, drawCar, drawFacade, drawGableRoof, drawGlow, drawRoofSign, GLASS, type QuarterBuilding } from './building.ts';

const TOOL_COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#9ca3af'];

function drawYard(c: Context): void {
    fillRoundedRect(c, '#b08350', 34, 182, 46, 30, 3);
    setStroke(c, '#9ca3af', 3); // Leiter
    for (const x of [40, 52]) strokeLine(c, [x, 186], [x, 208]);
    c.lineWidth = 2;
    for (let rung = 0; rung < 4; rung++) strokeLine(c, [40, 189 + rung * 6], [52, 189 + rung * 6]);
    fillRoundedRect(c, '#16a34a', 60, 188, 14, 18, 4); // Schubkarre
    fillEllipse(c, '#2b2f3a', 67, 210, 3, 3);
    fillRoundedRect(c, '#4b5563', 96, 182, 40, 10, 2); // Werkzeugregal
    TOOL_COLORS.forEach((color, index) => fillRoundedRect(c, color, 99 + index * 9, 184, 6, 6, 1));
}

function drawParking(c: Context): void {
    fillRect(c, '#9aa3b2', 196, 178, 104, 52);
    setStroke(c, '#fff', 1.5);
    for (let line = 0; line < 4; line++) strokeLine(c, [200 + line * 32, 178], [200 + line * 32, 202]);
    drawCar(c, 216, 192, Math.PI / 2, '#3b82f6');
    drawCar(c, 280, 192, Math.PI / 2, '#f4f4f5');
}

export const shop: QuarterBuilding = {
    footprint: { x: 40, y: 28, width: 230, height: 136 },
    paint(c, t) {
        drawGableRoof(c, { x: 40, y: 28, width: 230, height: 108 }, '#c4553a', '#a8442d');
        drawRoofSign(c, t('projects.signs.shop'), 155, 56, 11);
        drawAwning(c, { x: 48, y: 132, width: 214, height: 9 }, 10, ['#16a34a', '#ffffff']);
        drawFacade(c, { x: 40, y: 141, width: 230, height: 23 }, { wall: '#efe2cf', door: '#5b2e1c', window: GLASS });
        drawYard(c);
        drawParking(c);
    },
    lights(c, _time, isNight) {
        if (isNight) drawGlow(c, 155, 152, 46, 'rgba(255,214,120,0.38)');
    }
};
