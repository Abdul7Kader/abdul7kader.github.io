import { EMOJI_FONT, FONT, signText, type Context } from '../../canvas/shapes.ts';

const OUTLINE = 'rgba(10,16,32,0.55)';
const LINE_OFFSET = 0.55;

interface TextStyle {
    align?: CanvasTextAlign;
    weight?: number;
    /** Breite der dunklen Kontur, mit der Text auf jedem Hintergrund lesbar bleibt */
    outline?: number;
}

export function drawText(
    c: Context,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    { align = 'center', weight = 800, outline = 0 }: TextStyle = {}
): void {
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    if (outline) {
        c.lineJoin = 'round';
        c.lineWidth = outline;
        c.strokeStyle = OUTLINE;
        c.strokeText(text, x, y);
    }
    c.fillStyle = color;
    c.fillText(text, x, y);
}

export function measureText(c: Context, text: string, size: number, weight = 800): number {
    c.font = `${weight} ${size}px ${FONT}`;
    return c.measureText(text).width;
}

export function drawEmoji(c: Context, emoji: string, x: number, y: number, size: number): void {
    c.font = `${size}px ${EMOJI_FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#000';
    c.fillText(emoji, x, y);
}

/** Verteilt Text auf höchstens zwei Zeilen und verkleinert ihn, bis er in maxWidth passt. */
export function drawFittedText(c: Context, text: string, x: number, y: number, maxWidth: number, size: number, color: string): void {
    const words = text.split(' ');
    if (words.length === 1 || measureText(c, text, size) <= maxWidth) {
        signText(c, text, x, y, size, color, 800);
        return;
    }
    const splits = words.slice(1).map((_, index) => {
        const lines = [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')] as const;
        return { lines, width: Math.max(...lines.map((line) => measureText(c, line, size))) };
    });
    const { lines, width } = splits.reduce((best, split) => (split.width < best.width ? split : best));
    const fitted = width > maxWidth ? (size * maxWidth) / width : size;
    signText(c, lines[0], x, y - fitted * LINE_OFFSET, fitted, color, 800);
    signText(c, lines[1], x, y + fitted * LINE_OFFSET, fitted, color, 800);
}
