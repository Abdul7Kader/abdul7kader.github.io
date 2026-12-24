import { TAU, type Point } from '#domain/math.ts';
import type { ChapterId } from '#shared/contracts/chapters.ts';
import { createLayer, EMOJI_FONT, get2d, type Context } from '../../canvas/shapes.ts';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { WORLD } from '../../world/config/layout.ts';
import type { World } from '../../world/world.ts';

const MAX_PIXEL_RATIO = 2;
const DOT_RADIUS = 9;
const PULSE = { seconds: 1.2, growth: 10 };
const COLORS = {
    veil: 'rgba(255, 255, 255, 0.12)',
    visitedFill: '#fff',
    visitedStroke: '#16a34a',
    viewport: 'rgba(11, 18, 40, 0.55)',
    player: '#ff7a3d',
    playerHalo: 'rgba(255, 122, 61, 0.35)'
};

export interface MinimapState {
    visited: ReadonlySet<ChapterId>;
    next: ChapterId | null;
}

/** Zeichnet die Karte; der verkleinerte Boden wird nur neu berechnet, wenn er sich ändert. */
export function createMinimapPainter(canvas: HTMLCanvasElement, world: World): (state: MinimapState) => void {
    const c = get2d(canvas);
    let source: HTMLCanvasElement | null = null;
    let background: HTMLCanvasElement | null = null;

    function fitToPage(pixelRatio: number): void {
        const width = Math.round(canvas.clientWidth * pixelRatio);
        const height = Math.round(canvas.clientHeight * pixelRatio);
        if (canvas.width === width && canvas.height === height) return;
        Object.assign(canvas, { width, height });
        background = null;
    }

    function prepareBackground(): HTMLCanvasElement | null {
        const ground = world.getGround();
        if (!ground || (background && ground === source)) return background;
        const layer = createLayer(canvas.width, canvas.height);
        layer.context.imageSmoothingQuality = 'high';
        layer.context.drawImage(ground, 0, 0, canvas.width, canvas.height);
        layer.context.fillStyle = COLORS.veil;
        layer.context.fillRect(0, 0, canvas.width, canvas.height);
        source = ground;
        background = layer.canvas;
        return background;
    }

    return ({ visited, next }) => {
        if (!canvas.clientWidth) return; // auf dem Handy ausgeblendet
        const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
        fitToPage(pixelRatio);
        const ground = prepareBackground();
        if (!ground) return;
        const seconds = performance.now() / 1000;
        const toMap = ({ x, y }: Point): Point => ({
            x: (x * canvas.width) / WORLD.width / pixelRatio,
            y: (y * canvas.height) / WORLD.height / pixelRatio
        });

        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(ground, 0, 0);
        c.scale(pixelRatio, pixelRatio);
        for (const station of world.stations) {
            const center = toMap({ x: station.x + station.width / 2, y: station.base - station.height / 2 });
            drawStation(
                c,
                center,
                station.id,
                visited.has(station.id),
                station.id === next ? (seconds % PULSE.seconds) / PULSE.seconds : null
            );
        }
        const view = world.getView();
        const corner = toMap(view);
        const size = toMap({ x: view.width, y: view.height });
        drawViewport(c, corner, size, { x: canvas.width / pixelRatio, y: canvas.height / pixelRatio });
        drawPlayer(c, toMap(world.player), seconds);
    };
}

function circle(c: Context, { x, y }: Point, radius: number): void {
    c.beginPath();
    c.arc(x, y, radius, 0, TAU);
}

function drawStation(c: Context, center: Point, chapter: ChapterId, isVisited: boolean, pulse: number | null): void {
    const {
        colors: [color],
        emoji
    } = CHAPTER_APPEARANCE[chapter];
    if (pulse !== null) {
        c.strokeStyle = color;
        c.lineWidth = 2;
        c.globalAlpha = 1 - pulse;
        circle(c, center, DOT_RADIUS + pulse * PULSE.growth);
        c.stroke();
        c.globalAlpha = 1;
    }
    c.fillStyle = isVisited ? COLORS.visitedFill : color;
    circle(c, center, DOT_RADIUS);
    c.fill();
    c.strokeStyle = isVisited ? COLORS.visitedStroke : '#fff';
    c.lineWidth = 1.6;
    c.stroke();
    c.font = `11px ${EMOJI_FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(isVisited ? '✅' : emoji, center.x, center.y + 0.5);
}

function drawViewport(c: Context, corner: Point, size: Point, map: Point): void {
    c.strokeStyle = COLORS.viewport;
    c.lineWidth = 1.5;
    c.strokeRect(Math.max(1, corner.x), Math.max(1, corner.y), Math.min(map.x - 2, size.x), Math.min(map.y - 2, size.y));
}

function drawPlayer(c: Context, position: Point, seconds: number): void {
    c.fillStyle = COLORS.playerHalo;
    circle(c, position, 6 + Math.sin(seconds * 5) * 2);
    c.fill();
    c.fillStyle = COLORS.player;
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    circle(c, position, 4.5);
    c.fill();
    c.stroke();
}
