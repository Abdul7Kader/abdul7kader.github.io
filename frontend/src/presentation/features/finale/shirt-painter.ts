// Schreibt den Firmennamen wie mit einem Marker auf den Aufkleber im Foto. Falten und Licht des Shirts liegen darüber.
import { FONT, get2d } from '../../canvas/shapes.ts';

/** Lage des Aufklebers im Foto (Bildpixel des Originals, 838 × 944); band = Anteil des farbigen Streifens */
const STICKER = { x: 384, y: 668, width: 292, height: 140, rotation: -0.035, band: 0.3, radius: 11 };
const COLORS = { paper: '#fbfaf6', band: '#e8553a', bandText: '#ffffff', ink: '#16213f', edge: 'rgba(0, 0, 0, 0.08)', shadow: '#000000' };
/** Schriftgrößen des Namens: erst schrumpfen, dann zweizeilig, dann notfalls weiter schrumpfen */
const NAME = { maxSize: 46, minSizeOneLine: 26, sizeTwoLines: 40, minSize: 14, lineHeight: 1.02, sidePadding: 34, bottomPadding: 10 };
const BAND_TEXT = { sizeShare: 0.11, letterSpacing: '2px' };
const SHADOW = { blur: 'blur(3px)', alpha: 0.18, offsetY: 2 };
const FABRIC = { filter: 'grayscale(1) brightness(1.13) contrast(1.35)', alpha: 0.75 };
/** leichte Schräglage je Zeile, damit es handgeschrieben wirkt */
const HANDWRITING = { rotation: -0.025, perLine: 0.015, dropShare: 0.06 };
const MARKER_FONT = '"Permanent Marker", "Segoe Print", "Comic Sans MS", cursive';

type Context = CanvasRenderingContext2D;
export interface StickerText {
    company: string;
    band: string;
}

export const loadStickerFonts = (): Promise<unknown> =>
    Promise.all([document.fonts.load(`${NAME.sizeTwoLines}px ${MARKER_FONT}`), document.fonts.load(`800 16px ${FONT}`)]);

function stickerPath(context: Context): void {
    context.beginPath();
    context.roundRect(-STICKER.width / 2, -STICKER.height / 2, STICKER.width, STICKER.height, STICKER.radius);
}

function atSticker(context: Context, draw: () => void, offsetY = 0): void {
    context.save();
    context.translate(STICKER.x, STICKER.y + offsetY);
    context.rotate(STICKER.rotation);
    draw();
    context.restore();
}

/** Teilt einen Namen so, dass beide Zeilen möglichst gleich lang sind. */
function splitEvenly(name: string): string[] {
    const words = name.split(/\s+/);
    const splits = words.slice(1).map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')] as const);
    const unevenness = ([first, second]: readonly [string, string]) => Math.abs(first.length - second.length);
    return [...(splits.toSorted((a, b) => unevenness(a) - unevenness(b))[0] ?? [name])];
}

function layOutName(context: Context, name: string, areaHeight: number): { lines: string[]; size: number } {
    let lines = [name];
    let size = NAME.maxSize;
    const fits = () => {
        context.font = `${size}px ${MARKER_FONT}`;
        const wideEnough = lines.every((line) => context.measureText(line).width <= STICKER.width - NAME.sidePadding);
        return wideEnough && lines.length * size * NAME.lineHeight <= areaHeight - NAME.bottomPadding;
    };
    while (!fits() && size > NAME.minSizeOneLine) size--;
    if (!fits() && name.includes(' ')) {
        lines = splitEvenly(name);
        size = NAME.sizeTwoLines;
    }
    while (!fits() && size > NAME.minSize) size--;
    return { lines, size };
}

function writeName(context: Context, name: string): void {
    const areaTop = STICKER.height * (STICKER.band - 0.5);
    const areaHeight = STICKER.height * (1 - STICKER.band);
    const { lines, size } = layOutName(context, name, areaHeight);
    const lineHeight = size * NAME.lineHeight;
    const firstLine = areaTop + areaHeight / 2 - ((lines.length - 1) * lineHeight) / 2 + size * HANDWRITING.dropShare;
    context.fillStyle = COLORS.ink;
    context.font = `${size}px ${MARKER_FONT}`;
    lines.forEach((line, index) => {
        context.save();
        context.translate(0, firstLine + index * lineHeight);
        context.rotate(HANDWRITING.rotation + index * HANDWRITING.perLine);
        context.fillText(line, 0, 0);
        context.restore();
    });
}

function drawBand(context: Context, text: string): void {
    const top = -STICKER.height / 2;
    const height = STICKER.height * STICKER.band;
    context.save();
    stickerPath(context);
    context.clip();
    context.fillStyle = COLORS.band;
    context.fillRect(-STICKER.width / 2, top, STICKER.width, height);
    context.fillStyle = COLORS.bandText;
    context.font = `800 ${Math.round(STICKER.height * BAND_TEXT.sizeShare)}px ${FONT}`;
    context.letterSpacing = BAND_TEXT.letterSpacing;
    context.fillText(text, 0, top + height / 2 + 1);
    context.restore();
}

/** Aufkleber auf eigener Ebene in Fotogröße, bereits mit den Falten des Stoffs */
function createStickerLayer(photo: HTMLImageElement, { company, band }: StickerText): HTMLCanvasElement {
    const layer = document.createElement('canvas');
    layer.width = photo.naturalWidth;
    layer.height = photo.naturalHeight;
    const context = get2d(layer);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    atSticker(context, () => {
        stickerPath(context);
        context.fillStyle = COLORS.paper;
        context.fill();
        drawBand(context, band);
        if (company) writeName(context, company);
    });
    context.save();
    context.globalCompositeOperation = 'multiply';
    context.filter = FABRIC.filter;
    context.globalAlpha = FABRIC.alpha;
    context.drawImage(photo, 0, 0);
    context.restore();
    context.globalCompositeOperation = 'destination-in'; // wieder auf die Form des Aufklebers zuschneiden
    atSticker(context, () => {
        stickerPath(context);
        context.fill();
    });
    return layer;
}

export function paintShirt(canvas: HTMLCanvasElement, photo: HTMLImageElement, text: StickerText): void {
    canvas.width = photo.naturalWidth;
    canvas.height = photo.naturalHeight;
    const context = get2d(canvas);
    context.drawImage(photo, 0, 0);
    atSticker(
        context,
        () => {
            context.filter = SHADOW.blur;
            context.globalAlpha = SHADOW.alpha;
            context.fillStyle = COLORS.shadow;
            stickerPath(context);
            context.fill();
        },
        SHADOW.offsetY
    );
    context.drawImage(createStickerLayer(photo, text), 0, 0);
    atSticker(context, () => {
        context.strokeStyle = COLORS.edge;
        context.lineWidth = 1.2;
        stickerPath(context);
        context.stroke();
    });
}
