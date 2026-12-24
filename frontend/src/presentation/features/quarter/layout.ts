// Stadtplan des Projekt-Viertels (Welteinheiten): Wiese, Ringstraße und bis zu sechs Grundstücke in zwei Reihen.
import { clamp, distance, type Point } from '#domain/math.ts';

export interface Area {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const MAX_PROJECTS = 6;
export const PLOT = { width: 320, height: 250 };
export const GRASS = 40;
export const ROAD = 56;
const COLUMNS = 3;
const ROWS = 2;
const MARGIN = GRASS + ROAD;

export const TOWN = {
    width: MARGIN * 2 + COLUMNS * PLOT.width + (COLUMNS - 1) * ROAD,
    height: MARGIN * 2 + ROWS * PLOT.height + (ROWS - 1) * ROAD
};

/** Mittellinien der Straßen: eine vor, zwischen und hinter jeder Spalte und Reihe */
const roadCenters = (count: number, size: number) =>
    Array.from({ length: count + 1 }, (_, index) => GRASS + ROAD / 2 + index * (size + ROAD));
export const ROAD_X: readonly number[] = roadCenters(COLUMNS, PLOT.width);
export const ROAD_Y: readonly number[] = roadCenters(ROWS, PLOT.height);
export const ROAD_BOUNDS = { left: Math.min(...ROAD_X), right: Math.max(...ROAD_X), top: Math.min(...ROAD_Y), bottom: Math.max(...ROAD_Y) };

/** Linke Kreuzung der Mittelstraße */
export const START: Point = { x: ROAD_BOUNDS.left, y: (ROAD_BOUNDS.top + ROAD_BOUNDS.bottom) / 2 };

export const plotAt = (index: number): Area => ({
    x: MARGIN + (index % COLUMNS) * (PLOT.width + ROAD),
    y: MARGIN + Math.floor(index / COLUMNS) * (PLOT.height + ROAD),
    ...PLOT
});

export const isInside = ({ x, y }: Point, area: Area, reach = 0): boolean =>
    x >= area.x - reach && x <= area.x + area.width + reach && y >= area.y - reach && y <= area.y + area.height + reach;

/** Nächster Punkt auf einer Straßenmitte */
export function nearestRoadPoint({ x, y }: Point): Point {
    const onRoads = [
        ...ROAD_Y.map((roadY) => ({ x: clamp(x, ROAD_BOUNDS.left, ROAD_BOUNDS.right), y: roadY })),
        ...ROAD_X.map((roadX) => ({ x: roadX, y: clamp(y, ROAD_BOUNDS.top, ROAD_BOUNDS.bottom) }))
    ];
    return onRoads.reduce((best, point) => (distance(x, y, point.x, point.y) < distance(x, y, best.x, best.y) ? point : best));
}
