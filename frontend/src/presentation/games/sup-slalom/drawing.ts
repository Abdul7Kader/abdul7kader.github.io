import { fillEllipse, fillPolygon, fillRect, fillRoundedRect, fillStar, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import { GOLD } from '../engine/colors.ts';
import type { Field } from '../engine/field.ts';

const RIVER = { halfWidth: 190, sand: 14 };
const WAVES = 14;

export type FindKind = 'rock' | 'log' | 'star' | 'heart' | 'duck' | 'ramp';
/** Hindernis oder Fundstück auf dem Wasser */
export interface Find {
    kind: FindKind;
    x: number;
    y: number;
    halfWidth: number;
    halfHeight: number;
    isDone: boolean;
    isPassed: boolean;
    /** Kleinster seitlicher Abstand zum Board beim Vorbeifahren */
    closestGap: number;
}
export interface Board {
    x: number;
    y: number;
    /** Abstand zur Mitte der Spur; das Board neigt sich dorthin */
    lean: number;
    invulnerable: number;
    /** 1 → 0 während eines Sprungs */
    jump: number;
    wobble: number;
    paddle: number;
}
export interface BankItem {
    side: -1 | 1;
    y: number;
    size: number;
    isTree: boolean;
    offset: number;
}

export function drawRiver(
    c: Context,
    { centerX, width, height, tallness }: Field,
    lanes: readonly [number, number, number],
    scroll: number
): void {
    const left = centerX - RIVER.halfWidth;
    const right = centerX + RIVER.halfWidth;
    const water = c.createLinearGradient(left, 0, right, 0);
    water.addColorStop(0, '#38bdf8');
    water.addColorStop(0.5, '#0ea5e9');
    water.addColorStop(1, '#38bdf8');
    fillRect(c, '#6fbf5a', 0, 0, width, height);
    fillRect(c, '#e8d3a8', left - RIVER.sand, 0, right - left + RIVER.sand * 2, height);
    fillRect(c, water, left, 0, right - left, height);
    setStroke(c, 'rgba(255,255,255,0.35)', 2.5);
    c.lineCap = 'round';
    for (let i = 0; i < Math.round(WAVES * tallness); i++) {
        const x = left + 30 + ((i * 137) % (right - left - 60));
        const y = ((i * 47 + scroll) % (height + 40)) - 20;
        c.beginPath();
        c.moveTo(x - 12, y);
        c.quadraticCurveTo(x, y - 6, x + 12, y);
        c.stroke();
    }
    setStroke(c, 'rgba(255,255,255,0.12)', 2);
    c.setLineDash([14, 18]);
    for (const x of [(lanes[0] + lanes[1]) / 2, (lanes[1] + lanes[2]) / 2]) strokeLine(c, [x, -20 + (scroll % 32)], [x, height]);
    c.setLineDash([]);
}

export function drawBank(c: Context, { centerX }: Field, { side, y, size, isTree, offset }: BankItem): void {
    const x = centerX + side * (RIVER.halfWidth + 30 + offset);
    if (!isTree) {
        fillEllipse(c, '#9aa5b1', x, y, 14 * size, 10 * size);
        return;
    }
    fillEllipse(c, 'rgba(0,0,0,0.12)', x + 6, y + 8, 22 * size, 20 * size);
    fillEllipse(c, '#3f9d4a', x, y, 22 * size, 22 * size);
    fillEllipse(c, '#58b964', x - 5, y - 5, 12 * size, 12 * size);
}

const DRAW: Record<FindKind, (c: Context, find: Find, clock: number) => void> = {
    rock(c, { halfWidth, halfHeight, isDone }) {
        if (isDone) c.globalAlpha = 0.5;
        fillEllipse(c, 'rgba(255,255,255,0.5)', 0, 6, halfWidth + 6, halfHeight);
        fillEllipse(c, '#6b7280', 0, 0, halfWidth, halfHeight * 0.9);
        fillEllipse(c, '#9ca3af', -6, -6, halfWidth * 0.5, halfHeight * 0.45);
    },
    log(c, { halfWidth, halfHeight }) {
        fillRoundedRect(c, 'rgba(255,255,255,0.45)', -halfWidth - 6, -halfHeight + 4, halfWidth * 2 + 12, halfHeight * 2 + 6, 14);
        fillRoundedRect(c, '#8b5a2b', -halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2, 12);
        fillEllipse(c, '#a97142', halfWidth - 8, 0, 8, halfHeight - 2);
        setStroke(c, '#6b4220', 2);
        for (let x = -halfWidth + 20; x < halfWidth - 24; x += 30) strokeLine(c, [x, -8], [x + 14, -8]);
    },
    star(c, { y }, clock) {
        const scale = 1 + Math.sin(clock * 6 + y * 0.05) * 0.1;
        fillEllipse(c, 'rgba(255,255,255,0.35)', 0, 4, 16, 8);
        fillStar(c, GOLD, 0, 0, 14 * scale, 6 * scale);
        setStroke(c, '#f59e0b', 2);
        c.stroke();
    },
    heart(c, _find, clock) {
        const scale = 1 + Math.sin(clock * 7) * 0.1;
        c.scale(scale, scale);
        fillEllipse(c, 'rgba(255,255,255,0.45)', 0, 0, 25, 25);
        c.fillStyle = '#ff3d6e';
        c.beginPath();
        c.moveTo(0, 16);
        c.bezierCurveTo(-26, -2, -14, -20, 0, -8);
        c.bezierCurveTo(14, -20, 26, -2, 0, 16);
        c.fill();
        fillEllipse(c, 'rgba(255,255,255,0.6)', -7, -7, 3.5, 2.5);
    },
    duck(c, _find, clock) {
        fillEllipse(c, 'rgba(255,255,255,0.4)', 0, 10, 24, 8);
        c.translate(0, Math.sin(clock * 5) * 2);
        fillEllipse(c, '#ffd60a', 0, 0, 18, 13);
        fillEllipse(c, '#ffd60a', -8, -12, 10, 10);
        fillPolygon(c, '#ff8a3d', [-17, -12], [-26, -9], [-17, -6]);
        fillEllipse(c, '#1b2a4a', -10, -14, 1.8, 1.8);
    },
    ramp(c, { halfWidth, halfHeight }) {
        fillRoundedRect(c, '#c08552', -halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2, 6);
        for (const y of [4, -8]) fillPolygon(c, '#7ee8fa', [-14, y + 6], [0, y - 4], [14, y + 6], [14, y + 1], [0, y - 9], [-14, y + 1]);
    }
};

export function drawFind(c: Context, find: Find, clock: number): void {
    c.save();
    c.translate(find.x, find.y);
    DRAW[find.kind](c, find, clock);
    c.restore();
}

export function drawBoard(c: Context, { x, y, lean, invulnerable, jump, wobble, paddle }: Board): void {
    const height = Math.sin((1 - jump) * Math.PI);
    const stroke = 22 * Math.sin(paddle);
    fillEllipse(c, 'rgba(0,40,80,0.25)', x + height * 16, y + 6 + height * 18, 16, 44);
    c.save();
    c.translate(x, y - height * 20);
    c.scale(1 + height * 0.35, 1 + height * 0.35);
    c.rotate(lean * -0.004 + (wobble > 0 ? Math.sin(wobble * 30) * 0.15 : 0));
    if (invulnerable > 0 && Math.floor(invulnerable * 12) % 2) c.globalAlpha = 0.5;
    fillEllipse(c, '#fff', 0, 0, 15, 44);
    fillEllipse(c, '#ff8a3d', 0, 0, 5, 40);
    setStroke(c, '#334155', 3);
    strokeLine(c, [-stroke, -20], [stroke, 10]);
    fillEllipse(c, '#334155', stroke, 12, 4, 8);
    fillEllipse(c, '#1b2a4a', 0, -2, 11, 9);
    fillEllipse(c, '#e0a979', 0, -10, 8, 8);
    fillEllipse(c, '#2b1d14', 0, -13, 8, 5);
    c.restore();
}
