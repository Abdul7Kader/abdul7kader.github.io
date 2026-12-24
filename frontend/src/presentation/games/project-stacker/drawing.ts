import { fillPolygon, fillRect, fillRoundedRect, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import type { Field } from '../engine/field.ts';
import { drawText, measureText } from '../engine/text.ts';
import type { LabelKind } from './labels.ts';

export const BLOCK_HEIGHT = 30;
const DEPTH = 10;
export const HUES = { base: 222, p: 28, s: 212, e: 150 };
const SATURATION = { base: 30, block: 68 };
const LABEL = { maxSize: 13, minSize: 9, tagSize: 8.5, padding: 16, tagPadding: 10, tagGap: 6, minBlockWidth: 34 };
const YELLOW = '#facc15';

export interface Block {
    x: number;
    width: number;
    label: string;
    /** null = Fundament */
    kind: LabelKind | null;
    hue: number;
    /** 1 → 0 nach dem Aufsetzen */
    bounce: number;
}

/** Je höher der Turm, desto später der Abend */
export function drawSky(c: Context, { width, height }: Field, camera: number): void {
    const dusk = Math.min(1, camera / 500);
    const sky = c.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, `hsl(${215 + dusk * 25},${70 - dusk * 20}%,${72 - dusk * 45}%)`);
    sky.addColorStop(1, `hsl(${30 + dusk * 200},${80 - dusk * 40}%,${88 - dusk * 40}%)`);
    fillRect(c, sky, 0, 0, width, height);
    if (dusk > 0.2)
        for (let i = 0; i < 40; i++)
            fillRect(c, `rgba(255,255,255,${(dusk - 0.2) * 0.9})`, (i * 97) % width, (i * 53) % (height * 0.6), 2, 2);
    const ground = height - 40;
    for (let i = 0; i < 12; i++) {
        const tower = 40 + ((i * 37) % 70);
        fillRect(c, 'rgba(80,100,140,0.35)', i * 54, ground - tower + camera * 0.35, 46, tower + 40);
    }
    fillRect(c, '#6b7280', 0, ground + camera, width, 60);
    for (let x = 0; x < width; x += 60) fillRect(c, YELLOW, x, ground + 6 + camera, 30, 5);
}

export function drawBlock(c: Context, block: Block, y: number, field: Field, kindName: (kind: LabelKind) => string): void {
    const { x, width, hue, kind } = block;
    const right = x + width;
    const saturation = kind ? SATURATION.block : SATURATION.base;
    fillPolygon(c, `hsl(${hue},${saturation}%,74%)`, [x, y], [right, y], [right + DEPTH, y - DEPTH], [x + DEPTH, y - DEPTH]);
    fillPolygon(
        c,
        `hsl(${hue},${saturation - 8}%,40%)`,
        [right, y],
        [right + DEPTH, y - DEPTH],
        [right + DEPTH, y - DEPTH + BLOCK_HEIGHT],
        [right, y + BLOCK_HEIGHT]
    );
    fillRect(c, `hsl(${hue},${saturation}%,55%)`, x, y, width, BLOCK_HEIGHT);
    if (block.label && width > LABEL.minBlockWidth) drawLabel(c, block, y, field, kind ? kindName(kind).toUpperCase() : '');
}

/** Beschriftung auf dem Block: erst mit Art, dann ohne, dann kleiner – und wenn alles nicht passt, daneben */
function drawLabel(c: Context, { x, width, hue, label }: Block, y: number, field: Field, kindTag: string): void {
    const available = width - 14;
    const tagWidth = kindTag ? measureText(c, kindTag, LABEL.tagSize) + LABEL.tagPadding : 0;
    const fullWidth = measureText(c, label, LABEL.maxSize);
    const hasTag = tagWidth > 0 && fullWidth + tagWidth + LABEL.tagGap + LABEL.padding <= available;
    const size = Math.min(LABEL.maxSize, (LABEL.maxSize * (available - LABEL.padding)) / fullWidth);
    const centerX = x + width / 2;
    if (size < LABEL.minSize) {
        const isLeft = centerX < field.centerX;
        drawText(c, label, isLeft ? x + width + DEPTH + 8 : x - 8, y + 11, LABEL.maxSize * field.labelScale, '#fff', {
            align: isLeft ? 'left' : 'right',
            outline: 4
        });
        return;
    }
    const labelWidth = (fullWidth * size) / LABEL.maxSize;
    const total = labelWidth + LABEL.padding + (hasTag ? tagWidth + LABEL.tagGap : 0);
    const left = centerX - total / 2;
    fillRoundedRect(c, `hsla(${hue},70%,24%,0.82)`, left, y + 6, total, 18, 9);
    if (hasTag) {
        fillRoundedRect(c, 'rgba(255,255,255,0.22)', left + 4, y + 9, tagWidth, 12, 6);
        drawText(c, kindTag, left + 4 + tagWidth / 2, y + 15.5, LABEL.tagSize, '#fff');
    }
    drawText(c, label, left + total - labelWidth / 2 - LABEL.padding / 2, y + 15.5, size, '#fff');
}

/** Gestrichelte Linien zeigen, wo der Block genau passt. */
export function drawGuides(c: Context, { x, width }: Block, y: number): void {
    setStroke(c, 'rgba(255,255,255,0.55)', 1.5);
    c.setLineDash([4, 6]);
    for (const edge of [x, x + width]) strokeLine(c, [edge, y + BLOCK_HEIGHT], [edge, y - 30]);
    c.setLineDash([]);
}

export function drawCrane(c: Context, x: number, y: number): void {
    setStroke(c, '#475569', 2);
    strokeLine(c, [x, y], [x, y - 60]);
    fillRect(c, YELLOW, x - 8, y - 66, 16, 8);
}

export function drawLegend(c: Context, { height, labelScale }: Field, kindName: (kind: LabelKind) => string): void {
    const size = 11 * labelScale;
    let x = 16;
    for (const kind of ['p', 's', 'e'] as const) {
        const name = kindName(kind);
        fillRoundedRect(c, `hsl(${HUES[kind]},${SATURATION.block}%,55%)`, x, height - 22, 10, 10, 3);
        drawText(c, name, x + 16, height - 16.5, size, '#fff', { align: 'left', weight: 700 });
        x += 26 + measureText(c, name, size, 700);
    }
}
