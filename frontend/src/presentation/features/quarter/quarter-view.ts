// Leinwand des Projekt-Viertels: Größe, Zoom, Kamera, Bildtakt und das Zusammensetzen der Ebenen.
// Zeichnet nur, solange das Viertel zu sehen ist – 30 Bilder/s in Bewegung, 20 im Stand.
import { clamp, type Point } from '#domain/math.ts';
import type { Theme } from '#application/ports.ts';
import type { Translator } from '#application/i18n/translator.ts';
import { FrameScheduler } from '../../canvas/frame-scheduler.ts';
import { createLayer, fillRect, get2d, type Context } from '../../canvas/shapes.ts';
import { GRASS, isInside, ROAD, TOWN } from './layout.ts';
import { QUARTER_PALETTES } from './palette.ts';
import { drawActivity, drawHoverFrame, drawLights, drawTown, plotUnder, type Plot } from './quarter-scene.ts';
import { Walker, WALKER_RADIUS } from './walker.ts';

const VIEW = { minWorld: 430, maxWorld: 760, worldPerPixel: 0.95, aspect: 0.62, minWidth: 260, minHeight: 260, maxHeight: 460, follow: 8 };
const MAX_ZOOM = 2.2;
const MAX_PIXEL_RATIO = 1.5;
const RESOLUTION = { max: 1.5, step: 0.25 };
const PAUSE_MS = { busy: 1000 / 30, idle: 1000 / 20 };
const MAX_STEP_S = 0.1;
/** Als Belohnung wachsen die Gebäude nacheinander auf ihren Stand. */
const GROWTH = { stagger: 0.25, duration: 1.6 };

export interface QuarterOptions {
    plots: readonly Plot[];
    animateConstruction: boolean;
    still: boolean;
    /** Theme und Sprache bei jedem Bild frisch, damit ein Wechsel sofort sichtbar ist */
    getTheme: () => Theme;
    getTranslator: () => Translator;
    onNearbyChange: (index: number | null) => void;
    onFirstMove: () => void;
    onZoomChange: (zoom: { canZoomIn: boolean; canZoomOut: boolean }) => void;
}

interface TownImage {
    canvas: HTMLCanvasElement;
    resolution: number;
    theme: Theme;
    t: Translator;
}

export class QuarterView {
    readonly walker: Walker;
    /** Richtung aus der Tastatur */
    steering: Point = { x: 0, y: 0 };
    private readonly canvas: HTMLCanvasElement;
    private readonly c: Context;
    private readonly options: QuarterOptions;
    private readonly scheduler: FrameScheduler;
    private readonly observers: { disconnect: () => void }[];
    private readonly camera: Point;
    private width = 0;
    private height = 0;
    private pixelRatio = 1;
    private zoom = 1;
    private baseScale = 1;
    private time = 0;
    private isVisible = true;
    private town: TownImage | null = null;
    private hovered = -1;
    private nearby = -1;
    private hasReportedMove = false;

    constructor(canvas: HTMLCanvasElement, options: QuarterOptions) {
        this.canvas = canvas;
        this.c = get2d(canvas);
        this.options = options;
        this.walker = new Walker((x, y) => this.isBlocked(x, y));
        this.camera = { x: this.walker.x, y: this.walker.y };
        this.scheduler = new FrameScheduler((_now, dt) => this.frame(dt), MAX_STEP_S);
        this.observers = this.observe();
        this.resize();
    }

    destroy(): void {
        this.scheduler.stop();
        for (const observer of this.observers) observer.disconnect();
    }

    zoomBy(factor: number): void {
        this.setZoom(this.zoom * factor);
    }

    showAll(): void {
        this.setZoom(this.minZoom);
    }

    wake(): void {
        if (this.isVisible) this.scheduler.wake();
    }

    walkToPlot(index: number, onArrive?: () => void): void {
        const door = this.options.plots[index]?.door;
        if (door) this.walkTo(door, onArrive);
    }

    walkTo(target: Point, onArrive?: () => void): void {
        if (!this.options.still) this.walker.walkTo(target, onArrive);
        else {
            this.walker.jumpTo(target);
            onArrive?.();
        }
        this.wake();
    }

    plotAt(point: Point): number {
        return plotUnder(this.options.plots, point);
    }

    hover(index: number): void {
        this.hovered = index;
        this.canvas.style.cursor = index >= 0 ? 'pointer' : 'default';
    }

    isBlocked(x: number, y: number): boolean {
        const edge = GRASS + WALKER_RADIUS;
        if (x < edge || y < edge || x > TOWN.width - edge || y > TOWN.height - edge) return true;
        return this.options.plots.some(({ site }) => isInside({ x, y }, site, WALKER_RADIUS));
    }

    /** Bildschirmposition → Stadtkoordinaten */
    toTown({ x, y }: Point): Point {
        const { left, top } = this.canvas.getBoundingClientRect();
        const corner = this.corner;
        return { x: corner.x + (x - left) / this.scale, y: corner.y + (y - top) / this.scale };
    }

    private get scale(): number {
        return this.baseScale * this.zoom;
    }

    private get minZoom(): number {
        return Math.min(1, Math.min(this.width / TOWN.width, this.height / TOWN.height) / this.baseScale);
    }

    /** Linke obere Ecke des Ausschnitts; passt die ganze Stadt hinein, steht sie in der Mitte. */
    private get corner(): Point {
        const along = (center: number, visible: number, total: number) =>
            visible >= total ? (total - visible) / 2 : clamp(center - visible / 2, 0, total - visible);
        return {
            x: along(this.camera.x, this.width / this.scale, TOWN.width),
            y: along(this.camera.y, this.height / this.scale, TOWN.height)
        };
    }

    private observe(): { disconnect: () => void }[] {
        const resizeObserver = new ResizeObserver(() => {
            if (this.canvas.parentElement?.clientWidth !== this.width) this.resize();
        });
        if (this.canvas.parentElement) resizeObserver.observe(this.canvas.parentElement);
        const visibility = new IntersectionObserver(([entry]) => {
            this.isVisible = entry?.isIntersecting ?? true;
            this.wake();
        });
        visibility.observe(this.canvas);
        return [resizeObserver, visibility];
    }

    private resize(): void {
        const { canvas } = this;
        this.width = Math.max(VIEW.minWidth, canvas.parentElement?.clientWidth ?? 0);
        this.height = Math.round(clamp(this.width * VIEW.aspect, VIEW.minHeight, VIEW.maxHeight));
        this.baseScale = this.width / clamp(this.width * VIEW.worldPerPixel, VIEW.minWorld, VIEW.maxWorld);
        this.pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
        canvas.style.width = `${this.width}px`;
        canvas.style.height = `${this.height}px`;
        canvas.width = Math.round(this.width * this.pixelRatio);
        canvas.height = Math.round(this.height * this.pixelRatio);
        this.setZoom(this.zoom);
    }

    private setZoom(zoom: number): void {
        this.zoom = clamp(zoom, this.minZoom, MAX_ZOOM);
        this.options.onZoomChange({ canZoomIn: this.zoom < MAX_ZOOM, canZoomOut: this.zoom > this.minZoom });
        this.wake();
    }

    private get isGrowing(): boolean {
        const { animateConstruction, still, plots } = this.options;
        return animateConstruction && !still && this.time < GROWTH.stagger * plots.length + GROWTH.duration;
    }

    private frame(dt: number): number | null {
        this.time += dt;
        this.walker.update(this.steering, dt);
        const share = Math.min(1, dt * VIEW.follow);
        this.camera.x += (this.walker.x - this.camera.x) * share;
        this.camera.y += (this.walker.y - this.camera.y) * share;
        this.report();
        this.draw();
        if (!this.isVisible) return null;
        return this.walker.isBusy || this.isGrowing ? PAUSE_MS.busy : PAUSE_MS.idle;
    }

    private report(): void {
        const { plots, onNearbyChange, onFirstMove } = this.options;
        const nearby = plots.findIndex(({ area }) => isInside(this.walker, { ...area, height: area.height + ROAD / 2 }));
        if (nearby !== this.nearby) {
            this.nearby = nearby;
            onNearbyChange(nearby < 0 ? null : nearby);
        }
        if (this.walker.hasMoved && !this.hasReportedMove) {
            this.hasReportedMove = true;
            onFirstMove();
        }
    }

    private shownProgress(): number[] {
        return this.options.plots.map(({ progress }, index) =>
            this.isGrowing ? Math.round(progress * clamp((this.time - index * GROWTH.stagger) / GROWTH.duration, 0, 1)) : progress
        );
    }

    private draw(): void {
        const { c, canvas, scale, pixelRatio, corner } = this;
        const { plots, still, getTheme } = this.options;
        const theme = getTheme();
        const palette = QUARTER_PALETTES[theme];
        const progress = this.shownProgress();
        const time = still ? 0 : this.time;
        const zoomed = scale * pixelRatio;

        c.setTransform(1, 0, 0, 1, 0, 0);
        fillRect(c, palette.grass, 0, 0, canvas.width, canvas.height);
        c.setTransform(zoomed, 0, 0, zoomed, -corner.x * zoomed, -corner.y * zoomed);
        this.drawTown(theme, progress, Math.min(RESOLUTION.max, Math.ceil(zoomed / RESOLUTION.step) * RESOLUTION.step));
        drawActivity(c, plots, progress, time);
        const hovered = plots[this.hovered];
        if (hovered) drawHoverFrame(c, hovered, scale);
        if (palette.shade) {
            c.save();
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.globalCompositeOperation = 'multiply';
            fillRect(c, palette.shade, 0, 0, canvas.width, canvas.height);
            c.restore();
        }
        drawLights(c, plots, progress, time, theme === 'dark');
        this.walker.draw(c, time);
    }

    /** Während die Gebäude wachsen, wird die Stadt jedes Mal gezeichnet, danach nur noch kopiert. */
    private drawTown(theme: Theme, progress: readonly number[], resolution: number): void {
        const { plots, getTranslator } = this.options;
        const t = getTranslator();
        const palette = QUARTER_PALETTES[theme];
        if (this.isGrowing) {
            drawTown(this.c, plots, progress, palette, t, 1);
            return;
        }
        const { town } = this;
        if (town?.resolution !== resolution || town.theme !== theme || town.t !== t) {
            const { canvas, context } = createLayer(TOWN.width * resolution, TOWN.height * resolution);
            context.scale(resolution, resolution);
            drawTown(context, plots, progress, palette, t, resolution);
            this.town = { canvas, resolution, theme, t };
        }
        if (this.town) this.c.drawImage(this.town.canvas, 0, 0, TOWN.width, TOWN.height);
    }
}
