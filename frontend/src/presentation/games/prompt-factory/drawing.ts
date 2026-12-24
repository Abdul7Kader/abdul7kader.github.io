import type { Translator } from '#application/i18n/translator.ts';
import { easeOut, type Point } from '#domain/math.ts';
import { fillEllipse, fillRect, fillRoundedRect, roundedRect, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import { GOLD } from '../engine/colors.ts';
import { drawEmoji, drawFittedText, drawText } from '../engine/text.ts';
import { STEPS, type Card } from './steps.ts';

export const CARD = { width: 122, height: 60, gap: 14 };
const SLOT = { width: 76, height: 58, left: 176, gap: 6 };
const EYES = '#7ee8fa';

export type Mood = 'calm' | 'thinking' | 'happy';

export const slotX = (index: number): number => SLOT.left + index * (SLOT.width + SLOT.gap) + SLOT.width / 2;

export function drawCard(c: Context, { label, icon, color }: Card, x: number, y: number, scale: number, t: Translator, alpha = 1): void {
    const { width, height } = CARD;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.globalAlpha = alpha;
    fillRoundedRect(c, 'rgba(0,0,0,0.18)', -width / 2 + 2, -height / 2 + 5, width, height, 14);
    fillRoundedRect(c, color, -width / 2, -height / 2, width, height, 14);
    fillRoundedRect(c, 'rgba(255,255,255,0.18)', -width / 2 + 4, -height / 2 + 4, width - 8, height / 2 - 4, 10);
    drawEmoji(c, icon, -width / 2 + 20, 0, 21);
    drawFittedText(c, t(label), 15, 1, width - 44, 13, '#fff');
    c.restore();
}

function drawEyes(c: Context, y: number, mood: Mood, clock: number): void {
    switch (mood) {
        case 'happy':
            setStroke(c, EYES, 4);
            c.lineCap = 'round';
            for (const x of [-16, 16]) {
                c.beginPath();
                c.arc(x, y + 3, 8, Math.PI * 1.1, Math.PI * 1.9);
                c.stroke();
            }
            break;
        case 'thinking':
            [-18, 0, 18].forEach((x, index) => fillEllipse(c, EYES, x, y + Math.sin(clock * 14 + index) * 3, 4, 4));
            break;
        case 'calm': {
            const openness = Math.sin(clock * 1.7) > 0.96 ? 1.5 : 7;
            for (const x of [-16, 16]) fillEllipse(c, EYES, x, y, 6, openness);
        }
    }
}

export function drawRobot(c: Context, { x, y }: Point, mood: Mood, clock: number, label: string, labelColor: string, hop: number): void {
    c.save();
    c.translate(x, y + Math.sin(clock * 3) * 4 - hop * 6);
    setStroke(c, '#4b4f6b', 4);
    strokeLine(c, [0, -50], [0, -66]);
    fillEllipse(c, mood === 'calm' ? '#ff6b8b' : GOLD, 0, -70, 7, 7);
    fillRoundedRect(c, '#ffffff', -56, -50, 112, 92, 26);
    setStroke(c, '#d6d9ec', 3);
    c.stroke();
    fillRoundedRect(c, '#1d2147', -42, -36, 84, 50, 16);
    drawEyes(c, -11, mood, clock);
    fillRoundedRect(c, '#7b5cff', -30, 22, 60, 10, 5);
    drawText(c, label, 0, 58, 11, labelColor);
    c.restore();
}

/** Geprüftes Ergebnis, das aus dem Roboter aufsteigt */
export function drawReport(c: Context, { x, y }: Point, age: number, life: number): void {
    const progress = easeOut(age);
    c.save();
    c.globalAlpha = Math.min(1, (life - age) / 0.4);
    c.translate(x + 10 + progress * 60, y - 70 - progress * 50);
    c.rotate(-0.2 + progress * 0.2);
    fillRoundedRect(c, '#fff', -42, -28, 84, 56, 10);
    setStroke(c, '#16a34a', 3);
    c.stroke();
    drawText(c, '✓', -22, 0, 22, '#16a34a');
    for (const line of [-12, 0, 12]) fillRect(c, '#c9cde0', -6, line - 2, 36 - Math.abs(line), 4);
    c.restore();
}

function drawSlot(
    c: Context,
    { label, icon, color }: Card,
    x: number,
    y: number,
    state: 'done' | 'next' | 'open',
    clock: number,
    t: Translator
): void {
    const { width, height } = SLOT;
    const isDone = state === 'done';
    c.globalAlpha = state === 'open' ? 0.45 : 1;
    fillRoundedRect(c, isDone ? color : state === 'next' ? `${color}33` : '#f4f2fb', x - width / 2, y - height / 2, width, height, 12);
    if (!isDone) {
        setStroke(c, color, state === 'next' ? 4 + Math.sin(clock * 8) : 2);
        c.setLineDash([6, 5]);
        roundedRect(c, x - width / 2, y - height / 2, width, height, 12);
        c.stroke();
        c.setLineDash([]);
    }
    drawEmoji(c, icon, x, y - 12, 18);
    drawFittedText(c, t(label), x, y + 14, width - 8, 10.5, isDone ? '#fff' : color);
    c.globalAlpha = 1;
}

export function drawWorkflow(c: Context, y: number, filled: number, isPlaying: boolean, clock: number, t: Translator): void {
    const slotY = y + 6;
    const width = STEPS.length * (SLOT.width + SLOT.gap) - SLOT.gap + 24;
    fillRoundedRect(c, '#ffffff', SLOT.left - 12, y - 58, width, 108, 20);
    setStroke(c, '#e1dcff', 2);
    c.stroke();
    drawText(c, t('games.career.workflow'), SLOT.left, y - 40, 11, '#7b5cff', { align: 'left' });
    setStroke(c, '#d6d0f5', 2);
    for (let i = 1; i < STEPS.length; i++) strokeLine(c, [slotX(i) - SLOT.width / 2 - SLOT.gap, slotY], [slotX(i) - SLOT.width / 2, slotY]);
    STEPS.forEach((step, index) => {
        const state = index < filled ? 'done' : index === filled && isPlaying ? 'next' : 'open';
        drawSlot(c, step, slotX(index), slotY, state, clock, t);
    });
}

export function drawBelt(c: Context, width: number, y: number, scale: number, offset: number): void {
    c.save();
    c.translate(0, y);
    c.scale(1, scale);
    fillRoundedRect(c, '#3b3f5c', -10, -10, width + 20, 56, 12);
    for (let x = -(offset % 34); x < width + 34; x += 34) fillRect(c, '#4b5072', x, -6, 16, 48);
    c.restore();
    for (let x = 20; x < width; x += 70) fillEllipse(c, '#2b2e45', x, y + 52 * scale, 12, 12);
}
