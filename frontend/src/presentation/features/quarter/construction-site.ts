// Baustelle: Baugrube mit Bagger, Gerüst, Kran und Bauzaun. site = Grundfläche des Gebäudes
import { fillEllipse, fillRect, fillRoundedRect, setStroke, strokeLine, type Context, type Coordinates } from '../../canvas/shapes.ts';
import type { Area } from './layout.ts';

const YELLOW = '#f2b705';
const CRANE = { turnSpeed: 0.22, counterJib: 40, trussStep: 10, maxJib: 150, jibShare: 0.75, trolleySpeed: 0.7 };
const FENCE = { gap: 12, dash: [6, 5], color: '#f97316' };
const GRID_STEP = 12;

function drawExcavator(c: Context, x: number, y: number, time: number): void {
    fillRoundedRect(c, '#374151', x - 16, y - 14, 32, 7, 3);
    fillRoundedRect(c, '#374151', x - 16, y + 7, 32, 7, 3);
    c.save();
    c.translate(x, y);
    c.rotate(-2.4 + Math.sin(time * 1.2) * 0.35);
    fillRoundedRect(c, YELLOW, -12, -10, 24, 20, 4);
    fillRect(c, '#9fd4f5', 2, -8, 7, 7);
    fillRect(c, '#e0a800', 10, -3, 30, 6);
    fillRoundedRect(c, '#4b5563', 38, -6, 9, 12, 2);
    c.restore();
}

export function drawExcavation(c: Context, { x, y, width, height }: Area, time: number): void {
    fillRoundedRect(c, '#7a5c3e', x + 6, y + 6, width - 12, height - 12, 6);
    fillRoundedRect(c, '#8f7356', x + 14, y + 14, width - 28, height - 28, 4);
    setStroke(c, 'rgba(55,65,81,0.75)', 1.2); // Bewehrungsgitter
    for (let gridX = x + 22; gridX < x + width - 18; gridX += GRID_STEP) strokeLine(c, [gridX, y + 18], [gridX, y + height - 18]);
    for (let gridY = y + 22; gridY < y + height - 18; gridY += GRID_STEP) strokeLine(c, [x + 18, gridY], [x + width - 18, gridY]);
    drawExcavator(c, x + width - 30, y + height - 26, time);
}

/** builtTop: obere Kante des schon gebauten Teils */
export function drawScaffold(c: Context, { x, y, width, height }: Area, builtTop: number): void {
    const right = x + width;
    setStroke(c, '#d97706', 2);
    c.strokeRect(x - 5, y - 5, width + 10, height + 10);
    if (builtTop <= y) return;
    const planks = 'rgba(180,120,60,0.85)';
    fillRect(c, planks, x - 4, builtTop - 3, width + 8, 6);
    fillRect(c, planks, x - 9, y - 5, 6, builtTop - y + 5);
    fillRect(c, planks, right + 3, y - 5, 6, builtTop - y + 5);
    setStroke(c, 'rgba(217,119,6,0.5)', 1);
    for (let brace = y + 10; brace < builtTop - 4; brace += 22) {
        strokeLine(c, [x - 9, brace], [x - 3, brace + 11]);
        strokeLine(c, [right + 9, brace], [right + 3, brace + 11]);
    }
}

/** Turmdrehkran an der rechten oberen Ecke; der Ausleger kreist über der Baustelle. */
export function drawCrane(c: Context, site: Area, time: number): void {
    const jib = Math.min(CRANE.maxJib, site.width * CRANE.jibShare);
    const trolley = jib * (0.55 + Math.sin(time * CRANE.trolleySpeed) * 0.3);
    const angle = time * CRANE.turnSpeed;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    /** Punkt auf dem Ausleger, side = seitlicher Abstand */
    const at = (along: number, side = 0): Coordinates => [cos * along - sin * side, sin * along + cos * side];
    const box = (along: number, size: number, color: string) => {
        c.save();
        c.translate(...at(along));
        c.rotate(angle);
        fillRect(c, color, -size / 2, -size / 2, size, size);
        c.restore();
    };

    c.save();
    c.translate(site.x + site.width + 2, site.y + 6);
    setStroke(c, 'rgba(0,0,0,0.18)', 5);
    const [tailX, tailY] = at(-CRANE.counterJib);
    const [tipX, tipY] = at(jib);
    strokeLine(c, [tailX + 10, tailY + 14], [tipX + 10, tipY + 14]);
    fillRoundedRect(c, YELLOW, -7, -7, 14, 14, 2);
    setStroke(c, YELLOW, 5);
    strokeLine(c, [tailX, tailY], [tipX, tipY]);
    setStroke(c, '#b98900', 1);
    for (let along = -36; along < jib; along += CRANE.trussStep) strokeLine(c, at(along, 2.5), at(along + CRANE.trussStep, -2.5));
    box(-38, 12, '#6b7280');
    box(trolley, 8, '#374151');
    const [loadX, loadY] = at(trolley);
    fillRect(c, '#ff8a3d', loadX - 5, loadY + 9, 10, 6);
    fillEllipse(c, '#ef4444', tipX, tipY, 2.4, 2.4);
    c.restore();
}

export function drawFence(c: Context, { x, y, width, height }: Area): void {
    setStroke(c, FENCE.color, 2);
    c.setLineDash(FENCE.dash);
    c.strokeRect(x - FENCE.gap, y - FENCE.gap, width + FENCE.gap * 2, height + FENCE.gap * 2);
    c.setLineDash([]);
}

export function drawBlueprint(c: Context, { x, y, width, height }: Area): void {
    setStroke(c, 'rgba(37,99,235,0.7)', 1.5);
    c.setLineDash([6, 4]);
    c.strokeRect(x, y, width, height);
    c.setLineDash([]);
}
