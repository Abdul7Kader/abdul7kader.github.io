// Wegfindung: A* auf einem Raster, danach geglättet, damit die Figur nicht im Zickzack läuft.
import { distance, type Point } from '#domain/math.ts';
import { WORLD } from '../config/layout.ts';
import type { CollisionTest } from './collision.ts';
import { PriorityQueue } from './priority-queue.ts';

const CELL = 20;
const COLUMNS = Math.ceil(WORLD.width / CELL);
const ROWS = Math.ceil(WORLD.height / CELL);
/** Etwas breiter als die Figur, damit der Weg nicht an Kanten entlangschrammt */
const GRID_RADIUS = 15;
const SMOOTHING = { step: 8, radius: 14 };
/** So viele Felder weit wird um ein versperrtes Ziel herum nach einem freien gesucht */
const SEARCH_RANGE = 12;
const NEIGHBOURS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ dx, dy }))).filter(({ dx, dy }) => dx !== 0 || dy !== 0);

interface Cell {
    column: number;
    row: number;
}
const indexOf = ({ column, row }: Cell): number => row * COLUMNS + column;
const cellAt = (index: number): Cell => ({ column: index % COLUMNS, row: Math.floor(index / COLUMNS) });
const cellOf = ({ x, y }: Point): Cell => ({ column: Math.floor(x / CELL), row: Math.floor(y / CELL) });
const centerOf = ({ column, row }: Cell): Point => ({ x: (column + 0.5) * CELL, y: (row + 0.5) * CELL });

/** Kürzeste Rasterstrecke, wenn nichts im Weg stünde (gerade 1, schräg √2) */
function estimate(from: Cell, to: Cell): number {
    const dx = Math.abs(from.column - to.column);
    const dy = Math.abs(from.row - to.row);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

export type Pathfinder = (from: Point, to: Point) => Point[] | null;

export function createPathfinder(isBlocked: CollisionTest): Pathfinder {
    const blockedCells = Uint8Array.from({ length: COLUMNS * ROWS }, (_, index) => {
        const { x, y } = centerOf(cellAt(index));
        return isBlocked(x, y, GRID_RADIUS) ? 1 : 0;
    });
    const isFree = (cell: Cell) =>
        cell.column >= 0 && cell.row >= 0 && cell.column < COLUMNS && cell.row < ROWS && blockedCells[indexOf(cell)] === 0;

    function nearestFree({ column, row }: Cell): Cell | null {
        for (let range = 0; range < SEARCH_RANGE; range++) {
            for (let dy = -range; dy <= range; dy++) {
                for (let dx = -range; dx <= range; dx++) {
                    const cell = { column: column + dx, row: row + dy };
                    if (isFree(cell)) return cell;
                }
            }
        }
        return null;
    }

    /** Rasterfelder vom Start zum Ziel */
    function search(start: Cell, goal: Cell): Cell[] | null {
        const cost = new Float32Array(COLUMNS * ROWS).fill(Infinity);
        const previous = new Int32Array(COLUMNS * ROWS).fill(-1);
        const done = new Uint8Array(COLUMNS * ROWS);
        const queue = new PriorityQueue<number>();
        const goalIndex = indexOf(goal);
        cost[indexOf(start)] = 0;
        queue.push(0, indexOf(start));
        for (let current = queue.pop(); current !== undefined; current = queue.pop()) {
            if (current === goalIndex) return trace(previous, goalIndex);
            if (done[current]) continue;
            done[current] = 1;
            const cell = cellAt(current);
            for (const { dx, dy } of NEIGHBOURS) {
                const next = { column: cell.column + dx, row: cell.row + dy };
                const cutsCorner =
                    dx !== 0 && dy !== 0 && !(isFree({ ...cell, column: next.column }) && isFree({ ...cell, row: next.row }));
                if (!isFree(next) || cutsCorner) continue;
                const index = indexOf(next);
                const nextCost = (cost[current] ?? 0) + Math.hypot(dx, dy);
                if (nextCost >= (cost[index] ?? Infinity)) continue;
                cost[index] = nextCost;
                previous[index] = current;
                queue.push(nextCost + estimate(next, goal), index);
            }
        }
        return null;
    }

    function trace(previous: Int32Array, goalIndex: number): Cell[] {
        const cells: Cell[] = [];
        for (let index = goalIndex; index !== -1; index = previous[index] ?? -1) cells.push(cellAt(index));
        return cells.reverse();
    }

    function isLineFree(from: Point, to: Point): boolean {
        const steps = Math.ceil(distance(from.x, from.y, to.x, to.y) / SMOOTHING.step);
        for (let i = 1; i <= steps; i++) {
            const share = i / steps;
            if (isBlocked(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share, SMOOTHING.radius)) return false;
        }
        return true;
    }

    /** Lässt Zwischenpunkte weg, solange man geradeaus laufen kann. */
    function smooth(from: Point, points: Point[]): Point[] {
        const path: Point[] = [];
        let position = from;
        let index = 0;
        while (index < points.length) {
            const rest = points.slice(index);
            const farthest = rest.findLastIndex((point, offset) => offset === 0 || isLineFree(position, point));
            position = rest[farthest] ?? position;
            path.push(position);
            index += farthest + 1;
        }
        return path;
    }

    return (from, to) => {
        const start = nearestFree(cellOf(from));
        const goal = nearestFree(cellOf(to));
        const cells = start && goal && search(start, goal);
        if (!cells) return null;
        const points = cells.map(centerOf);
        if (!isBlocked(to.x, to.y)) points[points.length - 1] = to;
        return smooth(from, points);
    };
}
