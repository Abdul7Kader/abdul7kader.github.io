// Bodenebene: Gras, Hügel, Wege, Marktplatz, See und Landebahn. Wird einmal je Farbmodus vorgerendert.
import { TAU } from '#domain/math.ts';
import { seededRandom } from '#domain/random.ts';
import { createLayer, ellipse, fillEllipse, fillRect, fillRoundedRect, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import { HILL, LAKE, PLAZA, ROADS, ROAD_WIDTH, RUNWAY, WORLD } from '../config/layout.ts';
import type { WorldPalette } from '../config/palette.ts';

const SEED = 77;
const AMOUNT = { patches: 160, speckles: 9000, blades: 1700, flowers: 650 };
const PATCH = { minRadius: 60, radiusRange: 200, alpha: 0.35 };
const PETALS = 4;
const PLAZA_RINGS = { first: 30, step: 26 };
const ROAD = { edge: 8, dashWidth: 4, dash: [2, 22] };

type Random = () => number;
const either = (random: Random, colors: readonly string[]): string => colors[random() < 0.5 ? 0 : 1] ?? '';
const somewhere = (random: Random) => ({ x: random() * WORLD.width, y: random() * WORLD.height });

function paintGrass(c: Context, palette: WorldPalette, random: Random): void {
    fillRect(c, palette.grass, 0, 0, WORLD.width, WORLD.height);
    for (let i = 0; i < AMOUNT.patches; i++) {
        const { x, y } = somewhere(random);
        const radius = PATCH.minRadius + random() * PATCH.radiusRange;
        const color = either(random, palette.grassPatches);
        const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `rgba(${color},${PATCH.alpha})`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        fillRect(c, gradient, x - radius, y - radius, radius * 2, radius * 2);
    }
}

function paintHill(c: Context, palette: WorldPalette): void {
    const { x, y, radiusX, radiusY } = HILL;
    const gradient = c.createRadialGradient(x, y + 40, 20, x, y, radiusX);
    const { top, middle, edge } = palette.hill;
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.7, middle);
    gradient.addColorStop(1, edge);
    fillEllipse(c, gradient, x, y, radiusX, radiusY);
    setStroke(c, palette.hillEdge, 10);
    c.beginPath();
    c.ellipse(x, y + 6, radiusX * 0.82, radiusY * 0.78, 0, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
}

function paintPlants(c: Context, palette: WorldPalette, random: Random): void {
    for (let i = 0; i < AMOUNT.speckles; i++) {
        const color = either(random, palette.grassSpeckles);
        const { x, y } = somewhere(random);
        fillRect(c, color, x, y, 2, 2);
    }
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (let i = 0; i < AMOUNT.blades; i++) {
        const { x, y } = somewhere(random);
        c.strokeStyle = either(random, palette.grassBlades);
        strokeLine(c, [x - 4, y - 7], [x, y], [x + 4, y - 8]);
        strokeLine(c, [x, y], [x + 1, y - 10]);
    }
    for (let i = 0; i < AMOUNT.flowers; i++) {
        const { x, y } = somewhere(random);
        const color = palette.flowers[Math.floor(random() * palette.flowers.length)] ?? '';
        for (let petal = 0; petal < PETALS; petal++) {
            const angle = (petal / PETALS) * TAU;
            fillEllipse(c, color, x + Math.cos(angle) * 2.4, y + Math.sin(angle) * 2.4, 2.1, 2.1);
        }
        fillEllipse(c, palette.flowerCenter, x, y, 1.4, 1.4);
    }
}

function paintRunway(c: Context, palette: WorldPalette): void {
    const { x, y, width, height } = RUNWAY;
    fillRoundedRect(c, palette.runway, x, y, width, height, 8);
    for (let mark = x + 30; mark < x + width - 30; mark += 60) fillRect(c, palette.runwayMarks, mark, y + height / 2 - 2, 32, 4);
    for (let i = 0; i < 6; i++) fillRect(c, palette.runwayMarks, x + 10, y + 8 + i * 10, 18, 5);
}

function strokeRoads(c: Context, color: string, width: number): void {
    setStroke(c, color, width);
    for (const road of ROADS) strokeLine(c, ...road);
}

/** Wege (Rand, Belag, gestrichelte Mitte) und der Marktplatz, auf den sie zulaufen */
function paintRoads(c: Context, palette: WorldPalette): void {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    strokeRoads(c, palette.roadEdge, ROAD_WIDTH + ROAD.edge);
    fillEllipse(c, palette.roadEdge, PLAZA.x, PLAZA.y, PLAZA.radius + ROAD.edge / 2, PLAZA.radius + ROAD.edge / 2);
    strokeRoads(c, palette.road, ROAD_WIDTH);
    c.setLineDash(ROAD.dash);
    strokeRoads(c, palette.roadDash, ROAD.dashWidth);
    c.setLineDash([]);
    fillEllipse(c, palette.plaza, PLAZA.x, PLAZA.y, PLAZA.radius, PLAZA.radius);
    setStroke(c, palette.plazaRings, 2);
    for (let radius = PLAZA_RINGS.first; radius < PLAZA.radius; radius += PLAZA_RINGS.step) {
        ellipse(c, PLAZA.x, PLAZA.y, radius, radius);
        c.stroke();
    }
}

function paintLake(c: Context, palette: WorldPalette): void {
    const { x, y, radiusX, radiusY } = LAKE;
    fillEllipse(c, palette.shore, x, y, radiusX + 16, radiusY + 14);
    const water = c.createRadialGradient(x, y, 20, x, y, radiusX);
    water.addColorStop(0, palette.waterDeep);
    water.addColorStop(1, palette.waterShallow);
    fillEllipse(c, water, x, y, radiusX, radiusY);
}

/** resolution = Pixel je Welteinheit */
export function paintGround(resolution: number, palette: WorldPalette): HTMLCanvasElement {
    const { canvas, context: c } = createLayer(WORLD.width * resolution, WORLD.height * resolution);
    const random = seededRandom(SEED);
    c.scale(resolution, resolution);
    paintGrass(c, palette, random);
    paintHill(c, palette);
    paintPlants(c, palette, random);
    paintRunway(c, palette);
    paintRoads(c, palette);
    paintLake(c, palette);
    return canvas;
}
