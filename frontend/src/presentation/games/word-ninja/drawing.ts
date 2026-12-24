import { fillEllipse, fillRoundedRect, fillStar, setStroke, type Context } from '../../canvas/shapes.ts';
import { GOLD } from '../engine/colors.ts';
import { drawText } from '../engine/text.ts';
import { LANGUAGE_COLORS, type WordLanguage } from './words.ts';

export const ITEM_HEIGHT = 40;
export const WORD_SIZE = 19;
const GLOW_PADDING = 8;

export function drawBomb(c: Context, clock: number): void {
    const spark = 5 + Math.sin(clock * 30) * 2;
    fillEllipse(c, 'rgba(255,90,90,0.22)', 0, 0, 34, 34);
    fillEllipse(c, '#1f2433', 0, 4, 21, 21);
    fillEllipse(c, 'rgba(255,255,255,0.35)', -7, -4, 6, 5);
    fillRoundedRect(c, '#4b5263', -6, -22, 12, 9, 2);
    setStroke(c, '#a0763c', 3);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -22);
    c.quadraticCurveTo(6, -32, 14, -30);
    c.stroke();
    fillStar(c, GOLD, 15, -31, spark, spark * 0.4, 6, clock * 8);
    fillEllipse(c, '#ff6b35', 15, -31, 2.5, 2.5);
}

export function drawWord(
    c: Context,
    { text, language, isGold }: { text: string; language: WordLanguage; isGold: boolean },
    width: number,
    clock: number
): void {
    const left = -width / 2;
    const top = -ITEM_HEIGHT / 2;
    if (isGold) {
        const glow = `rgba(255,209,102,${0.35 + Math.sin(clock * 8) * 0.15})`;
        fillRoundedRect(
            c,
            glow,
            left - GLOW_PADDING,
            top - GLOW_PADDING,
            width + GLOW_PADDING * 2,
            ITEM_HEIGHT + GLOW_PADDING * 2,
            ITEM_HEIGHT / 2 + GLOW_PADDING
        );
    }
    fillRoundedRect(c, 'rgba(0,0,0,0.25)', left + 2, top + 5, width, ITEM_HEIGHT, ITEM_HEIGHT / 2);
    fillRoundedRect(c, isGold ? '#fff3cf' : '#fff', left, top, width, ITEM_HEIGHT, ITEM_HEIGHT / 2);
    fillRoundedRect(c, isGold ? '#f59e0b' : LANGUAGE_COLORS[language], left + 5, top + 5, 30, ITEM_HEIGHT - 10, ITEM_HEIGHT / 2 - 5);
    drawText(c, language.toUpperCase(), left + 20, 1, 11, '#fff');
    drawText(c, text, 17, 1, WORD_SIZE, '#1d2433');
}
