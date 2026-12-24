// Zeichnet das Projekt-Viertel. Jedes Projekt steht so weit, wie sein Fortschritt reicht:
// Baugrube mit Bagger → Rohbau mit Gerüst und Kran → fertiges Gebäude mit Besuchern.
import type { Project } from '#shared/contracts/resume.ts';
import type { Translator } from '#application/i18n/translator.ts';
import type { Point } from '#domain/math.ts';
import { stageOf } from '#domain/resume/ratings.ts';
import {
    createLayer,
    FONT,
    fillEllipse,
    fillRect,
    fillRoundedRect,
    roundedRect,
    setStroke,
    signText,
    strokeLine,
    type Context
} from '../../canvas/shapes.ts';
import type { QuarterBuilding } from './buildings/building.ts';
import { drawGlow, drawTree, drawVisitor } from './buildings/building.ts';
import { QUARTER_BUILDINGS } from './buildings/index.ts';
import { drawBlueprint, drawCrane, drawExcavation, drawFence, drawScaffold } from './construction-site.ts';
import { GRASS, isInside, PLOT, plotAt, ROAD, ROAD_BOUNDS, ROAD_X, ROAD_Y, TOWN, type Area } from './layout.ts';
import type { QuarterPalette } from './palette.ts';

const GRASS_TUFTS = 160;
const GHOST_ALPHA = 0.32;
const VISITORS = { count: 3, speed: 16, spacing: 90, margin: 30, colors: ['#2a9d8f', '#e76f51', '#3a86ff', '#f4a261'] };
const CRANE_OFFSET_S = 1.7;
const TITLE = { size: 13, minSize: 10, padding: 40, fromBottom: 12, height: 19 };
const DOOR = { below: 26, plotEdge: 26 };
const LAMPS = ROAD_X.flatMap((x) => ROAD_Y.map((y) => ({ x: x + ROAD / 2 - 4, y: y - ROAD / 2 + 4 })));
const LAMP_GLOW = { radius: 40, color: 'rgba(255,226,150,0.55)' };
const HOVER = { color: 'rgba(255,170,60,0.9)', width: 3 };
/** Unterster Streifen des Grundstücks zählt beim Anklicken nicht mehr zum Gebäude. */
const CLICK_MARGIN_BOTTOM = 40;

export interface Plot {
    title: string;
    progress: number;
    building: QuarterBuilding;
    area: Area;
    /** Grundfläche des Gebäudes in Stadtkoordinaten */
    site: Area;
    door: Point;
}

export function createPlots(projects: readonly Project[]): Plot[] {
    return projects.map(({ title, progress, building: type }, index) => {
        const building = QUARTER_BUILDINGS[type];
        const area = plotAt(index);
        const { footprint } = building;
        const site = { ...footprint, x: area.x + footprint.x, y: area.y + footprint.y };
        const door = { x: site.x + site.width / 2, y: Math.min(area.y + area.height - DOOR.plotEdge, site.y + site.height + DOOR.below) };
        return { title, progress, building, area, site, door };
    });
}

export const plotUnder = (plots: readonly Plot[], point: Point): number =>
    plots.findIndex(({ area }) => isInside(point, { ...area, height: area.height - CLICK_MARGIN_BOTTOM }));

function drawOnPlot(c: Context, { area }: Plot, draw: () => void): void {
    c.save();
    c.translate(area.x, area.y);
    draw();
    c.restore();
}

function drawStreets(c: Context, palette: QuarterPalette): void {
    const { width, height } = TOWN;
    fillRect(c, palette.grass, 0, 0, width, height);
    for (let i = 0; i < GRASS_TUFTS; i++) fillRect(c, palette.grassTufts, (i * 173) % width, (i * 97) % height, 3, 3);
    fillRect(c, palette.curb, GRASS - 4, GRASS - 4, width - GRASS * 2 + 8, height - GRASS * 2 + 8);
    fillRect(c, palette.road, GRASS, GRASS, width - GRASS * 2, height - GRASS * 2);
    setStroke(c, palette.marking, 2);
    c.setLineDash([14, 12]);
    for (const y of ROAD_Y) strokeLine(c, [ROAD_BOUNDS.left, y], [ROAD_BOUNDS.right, y]);
    for (const x of ROAD_X) strokeLine(c, [x, ROAD_BOUNDS.top], [x, ROAD_BOUNDS.bottom]);
    c.setLineDash([]);
    const middle = (ROAD_BOUNDS.top + ROAD_BOUNDS.bottom) / 2;
    for (const x of ROAD_X.slice(1, -1)) {
        for (let stripe = 0; stripe < 5; stripe++) fillRect(c, palette.marking, x - 24 + stripe * 10, middle - ROAD / 2 + 4, 5, ROAD - 8);
    }
    for (let x = 22; x < width; x += 58) {
        drawTree(c, x, 18, 15);
        drawTree(c, x + 28, height - 18, 14);
    }
    for (let y = 70; y < height - 40; y += 62) {
        drawTree(c, 18, y, 14);
        drawTree(c, width - 18, y + 30, 15);
    }
    for (const { x, y } of LAMPS) {
        fillEllipse(c, '#4b5563', x, y, 4, 4);
        fillEllipse(c, '#e5e7eb', x, y, 2, 2);
    }
}

function drawTitle(c: Context, { title, area }: Plot, palette: QuarterPalette): void {
    const maxWidth = PLOT.width - TITLE.padding;
    const setSize = (size: number) => {
        c.font = `800 ${size}px ${FONT}`;
    };
    setSize(TITLE.size);
    const size = Math.max(TITLE.minSize, Math.min(TITLE.size, (TITLE.size * maxWidth) / c.measureText(title).width));
    setSize(size);
    let text = title;
    while (c.measureText(text).width > maxWidth && text.length > 4) text = `${text.slice(0, -2).trim()}…`;
    const width = c.measureText(text).width + 18;
    const x = area.x + area.width / 2;
    const y = area.y + area.height - TITLE.fromBottom;
    fillRoundedRect(c, palette.titleBackground, x - width / 2, y - TITLE.height / 2, width, TITLE.height, TITLE.height / 2);
    signText(c, text, x, y + 0.5, size, palette.title, 800);
}

/** Noch nicht gebauter Teil: das fertige Gebäude blass und in Graustufen */
function createGhost({ building }: Plot, t: Translator, resolution: number): HTMLCanvasElement {
    const { canvas, context: c } = createLayer(PLOT.width * resolution, PLOT.height * resolution);
    c.scale(resolution, resolution);
    building.paint(c, t);
    // Sättigung entfernen, aber nur dort, wo schon gemalt ist
    c.globalCompositeOperation = 'source-atop';
    const layer = createLayer(canvas.width, canvas.height);
    layer.context.drawImage(canvas, 0, 0);
    layer.context.globalCompositeOperation = 'saturation';
    fillRect(layer.context, '#808080', 0, 0, canvas.width, canvas.height);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(layer.canvas, 0, 0);
    return canvas;
}

function drawShell(c: Context, plot: Plot, progress: number, t: Translator, resolution: number): void {
    const { site, area, building } = plot;
    const builtTop = site.y + site.height * (1 - progress / 100);
    fillRect(c, '#c9ccd2', site.x, site.y, site.width, site.height);
    c.globalAlpha = GHOST_ALPHA;
    c.drawImage(createGhost(plot, t, resolution), area.x, area.y, area.width, area.height);
    c.globalAlpha = 1;
    c.save(); // gebaut ist nur der vordere Teil
    c.beginPath();
    c.rect(site.x - 2, builtTop, site.width + 4, site.y + site.height - builtTop + 2);
    c.clip();
    drawOnPlot(c, plot, () => building.paint(c, t));
    c.restore();
    drawScaffold(c, site, builtTop);
    drawFence(c, site);
}

function drawPlot(c: Context, plot: Plot, progress: number, palette: QuarterPalette, t: Translator, resolution: number): void {
    const { area, site, building } = plot;
    fillRoundedRect(c, building.onSand ? palette.sand : palette.plot, area.x, area.y, area.width, area.height, 10);
    switch (stageOf(progress)) {
        case 'done':
            drawOnPlot(c, plot, () => building.paint(c, t));
            break;
        case 'build':
            drawShell(c, plot, progress, t, resolution);
            break;
        case 'base':
            drawBlueprint(c, site);
            drawFence(c, site);
            drawOnPlot(c, plot, () => building.prepare?.(c));
    }
    drawTitle(c, plot, palette);
}

/** Alles Unbewegte; wird einmal vorgezeichnet. progress: angezeigter Baufortschritt je Projekt */
export function drawTown(
    c: Context,
    plots: readonly Plot[],
    progress: readonly number[],
    palette: QuarterPalette,
    t: Translator,
    resolution: number
): void {
    drawStreets(c, palette);
    plots.forEach((plot, index) => drawPlot(c, plot, progress[index] ?? 0, palette, t, resolution));
}

function drawVisitors(c: Context, plotIndex: number, time: number): void {
    for (let i = 0; i < VISITORS.count; i++) {
        const walked = time * VISITORS.speed + i * VISITORS.spacing + plotIndex * 37;
        const x = VISITORS.margin + (walked % (PLOT.width - VISITORS.margin * 2));
        const color = VISITORS.colors[(i + plotIndex) % VISITORS.colors.length] ?? '#2a9d8f';
        drawVisitor(c, x, PLOT.height - 48 + Math.sin(time * 0.8 + i * 2) * 6, color);
    }
}

export function drawActivity(c: Context, plots: readonly Plot[], progress: readonly number[], time: number): void {
    plots.forEach((plot, index) => {
        const stage = stageOf(progress[index] ?? 0);
        if (stage === 'build') drawCrane(c, plot.site, time + index * CRANE_OFFSET_S);
        else if (stage === 'base') drawExcavation(c, plot.site, time);
        else {
            drawOnPlot(c, plot, () => {
                plot.building.animate?.(c, time);
                drawVisitors(c, index, time);
            });
        }
    });
}

export function drawHoverFrame(c: Context, { area }: Plot, scale: number): void {
    setStroke(c, HOVER.color, HOVER.width / scale);
    roundedRect(c, area.x + 2, area.y + 2, area.width - 4, area.height - 4, 10);
    c.stroke();
}

export function drawLights(c: Context, plots: readonly Plot[], progress: readonly number[], time: number, isNight: boolean): void {
    if (isNight) for (const { x, y } of LAMPS) drawGlow(c, x, y, LAMP_GLOW.radius, LAMP_GLOW.color);
    plots.forEach((plot, index) => {
        if (stageOf(progress[index] ?? 0) === 'done') drawOnPlot(c, plot, () => plot.building.lights?.(c, time, isNight));
    });
}
