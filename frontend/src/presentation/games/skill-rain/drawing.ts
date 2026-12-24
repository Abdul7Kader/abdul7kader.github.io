import { fillEllipse, fillPolygon, fillRect, fillRoundedRect, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import { drawText } from '../engine/text.ts';

export const PILL = { height: 32, padding: 34, fontSize: 15 };
const GLOW_PADDING = 7;
const BUG = { dark: '#3b1020', body: '#e63950' };

export interface Basket {
    x: number;
    y: number;
    width: number;
    wobble: number;
    squash: number;
    lean: number;
    /** Farben der zuletzt gefangenen Skills */
    contents: string[];
}

export function drawBasket(c: Context, { x, y, width, wobble, squash, lean, contents }: Basket): void {
    const half = width / 2;
    c.save();
    c.translate(x, y);
    c.rotate(lean + (wobble > 0 ? Math.sin(wobble * 40) * 0.12 : 0));
    c.scale(1 + squash * 0.08, 1 - squash * 0.1);
    fillEllipse(c, 'rgba(0,0,0,0.12)', 0, 34, half, 6);
    contents.forEach((color, index) => {
        c.save();
        c.translate(-half + 18 + index * 17, -14);
        c.rotate((index - 2) * 0.16);
        fillRoundedRect(c, color, -9, -11, 18, 26, 8);
        fillRoundedRect(c, 'rgba(255,255,255,0.45)', -5, -7, 10, 4, 2);
        c.restore();
    });
    fillPolygon(c, '#c98b4f', [-half, -8], [half, -8], [half - 12, 30], [-half + 12, 30]);
    setStroke(c, '#a86f3a', 2);
    for (let row = 2; row < 30; row += 9) strokeLine(c, [-half + 4 + row * 0.3, row], [half - 4 - row * 0.3, row]);
    for (let column = -half + 16; column < half - 8; column += 14) strokeLine(c, [column, -8], [column * 0.8, 30]);
    fillRoundedRect(c, '#8a5a2b', -half - 4, -14, width + 8, 10, 5);
    c.restore();
}

export function drawBug(c: Context, phase: number): void {
    c.rotate(Math.sin(phase) * 0.2);
    fillEllipse(c, 'rgba(255,95,109,0.22)', 0, 0, 27, 27);
    setStroke(c, BUG.dark, 3);
    c.lineCap = 'round';
    [-9, 0, 9].forEach((leg, index) => {
        const kick = Math.sin(phase * 5 + index) * 3;
        strokeLine(c, [-10, leg], [-20, leg + kick]);
        strokeLine(c, [10, leg], [20, leg - kick]);
    });
    for (const side of [-1, 1]) strokeLine(c, [side * 4, -14], [side * 9, -22]);
    fillEllipse(c, BUG.body, 0, 2, 13, 16);
    fillEllipse(c, BUG.dark, 0, -13, 8, 6);
    fillRect(c, BUG.dark, -1, -10, 2, 27);
    for (const [x, y] of [
        [-6, -1],
        [6, 3],
        [-5, 9]
    ] as const)
        fillEllipse(c, BUG.dark, x, y, 2.6, 2.6);
    for (const x of [-3, 3]) fillEllipse(c, '#fff', x, -14, 1.8, 1.8);
}

export function drawPill(
    c: Context,
    { label, color, isGold }: { label: string; color: string; isGold: boolean },
    width: number,
    rotation: number,
    clock: number
): void {
    const { height } = PILL;
    const left = -width / 2;
    const top = -height / 2;
    c.rotate(rotation);
    if (isGold) {
        const glow = `rgba(255,209,102,${0.45 + Math.sin(clock * 8) * 0.15})`;
        fillRoundedRect(
            c,
            glow,
            left - GLOW_PADDING,
            top - GLOW_PADDING,
            width + GLOW_PADDING * 2,
            height + GLOW_PADDING * 2,
            height / 2 + GLOW_PADDING
        );
    }
    fillRoundedRect(c, 'rgba(10,30,60,0.16)', left + 1, top + 4, width, height, height / 2);
    fillRoundedRect(c, isGold ? '#fff3cf' : '#fff', left, top, width, height, height / 2);
    fillEllipse(c, color, left + 15, 0, 6, 6);
    drawText(c, label, 9, 1, PILL.fontSize, '#1b2a4a');
}
