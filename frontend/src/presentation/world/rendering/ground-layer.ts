// Der Boden liegt als ein großes Bild vor. Gezeichnet wird er in Kacheln, die schon auf Bildschirmgröße gebracht sind.
import { createLayer, type Context } from '../../canvas/shapes.ts';
import { WORLD } from '../config/layout.ts';
import type { WorldPalette } from '../config/palette.ts';
import { PERFORMANCE } from '../config/performance.ts';
import type { Box } from '../geometry.ts';
import { paintGround } from '../sprites/ground.ts';

const TILE = PERFORMANCE.groundTileSize;
const COLUMNS = Math.ceil(WORLD.width / TILE);
const ROWS = Math.ceil(WORLD.height / TILE);

interface Tile {
    canvas: HTMLCanvasElement;
    x: number;
    y: number;
}

export class GroundLayer {
    image: HTMLCanvasElement;
    private readonly resolution: number;
    private readonly tiles = new Map<string, Tile>();

    constructor(palette: WorldPalette, resolution: number) {
        this.resolution = resolution;
        this.image = paintGround(resolution, palette);
    }

    setPalette(palette: WorldPalette): void {
        this.image = paintGround(this.resolution, palette);
        this.tiles.clear();
    }

    /** scale = Gerätepixel je Welteinheit, offset = Lage der Zielfläche in Gerätepixeln */
    draw(c: Context, [left, top, right, bottom]: Box, scale: number, offsetX: number, offsetY: number): void {
        const lastColumn = Math.min(COLUMNS - 1, Math.floor(right / TILE));
        const lastRow = Math.min(ROWS - 1, Math.floor(bottom / TILE));
        c.save();
        c.setTransform(1, 0, 0, 1, -offsetX, -offsetY);
        for (let row = Math.max(0, Math.floor(top / TILE)); row <= lastRow; row++) {
            for (let column = Math.max(0, Math.floor(left / TILE)); column <= lastColumn; column++) {
                const tile = this.tile(column, row, scale);
                c.drawImage(tile.canvas, tile.x, tile.y);
            }
        }
        c.restore();
    }

    private tile(column: number, row: number, scale: number): Tile {
        const key = `${column},${row},${scale}`;
        const tile = this.tiles.get(key) ?? this.cut(column * TILE, row * TILE, scale);
        this.tiles.delete(key); // ans Ende setzen: zuletzt benutzt
        this.tiles.set(key, tile);
        const [oldest] = this.tiles.keys();
        if (this.tiles.size > PERFORMANCE.maxGroundTiles && oldest !== undefined) this.tiles.delete(oldest);
        return tile;
    }

    private cut(left: number, top: number, scale: number): Tile {
        const width = Math.min(TILE, WORLD.width - left);
        const height = Math.min(TILE, WORLD.height - top);
        const x = Math.round(left * scale);
        const y = Math.round(top * scale);
        const { canvas, context } = createLayer(Math.round((left + width) * scale) - x, Math.round((top + height) * scale) - y);
        const { resolution } = this;
        context.imageSmoothingQuality = 'high';
        context.drawImage(
            this.image,
            left * resolution,
            top * resolution,
            width * resolution,
            height * resolution,
            0,
            0,
            canvas.width,
            canvas.height
        );
        return { canvas, x, y };
    }
}
