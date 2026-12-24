// Unbewegliches wird einmal in ein kleines Bild gezeichnet und danach nur noch kopiert – auf ganze Pixel gerundet,
// damit der Browser nicht filtern muss. Je Auflösung gibt es einen eigenen Satz (scharf und während der Fahrt).
import { createLayer, type Context } from '../../canvas/shapes.ts';
import type { Box } from '../geometry.ts';
import type { Viewport } from './viewport.ts';

const MAX_RESOLUTIONS = 2;

interface Sprite {
    canvas: HTMLCanvasElement;
    /** Linke obere Ecke relativ zum Bezugspunkt */
    left: number;
    top: number;
    version: string;
}

export interface SpriteSource {
    key: string;
    box: Box;
    paint: (c: Context) => void;
    /** Ändert sich die Fassung, wird das Bild neu gezeichnet. */
    version?: string;
}

export class SpriteCache {
    private readonly sprites = new Map<number, Map<string, Sprite>>();
    private readonly viewport: Viewport;

    constructor(viewport: Viewport) {
        this.viewport = viewport;
    }

    clear(): void {
        this.sprites.clear();
    }

    /** Zeichnet das Bild mit seinem Bezugspunkt an (x, y). */
    draw(c: Context, source: SpriteSource, x: number, y: number): void {
        const { scale } = this.viewport;
        const { canvas, left, top } = this.get(source, scale);
        c.drawImage(
            canvas,
            Math.round((x + left) * scale) / scale,
            Math.round((y + top) * scale) / scale,
            canvas.width / scale,
            canvas.height / scale
        );
    }

    private get({ key, box, paint, version = '' }: SpriteSource, scale: number): Sprite {
        const sprites = this.forScale(scale);
        const existing = sprites.get(key);
        if (existing?.version === version) return existing;
        const [left, top, right, bottom] = box;
        const { canvas, context } = createLayer(Math.max(1, (right - left) * scale), Math.max(1, (bottom - top) * scale));
        context.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
        paint(context);
        const sprite = { canvas, left, top, version };
        sprites.set(key, sprite);
        return sprite;
    }

    private forScale(scale: number): Map<string, Sprite> {
        const existing = this.sprites.get(scale);
        if (existing) return existing;
        const created = new Map<string, Sprite>();
        this.sprites.set(scale, created);
        const [oldest] = this.sprites.keys();
        if (this.sprites.size > MAX_RESOLUTIONS && oldest !== undefined) this.sprites.delete(oldest);
        return created;
    }
}
