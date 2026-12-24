import { describe, expect, it } from 'vitest';
import { WORLD } from '#presentation/world/config/layout.ts';
import { createPathfinder } from '#presentation/world/simulation/pathfinding.ts';
import { PriorityQueue } from '#presentation/world/simulation/priority-queue.ts';

describe('PriorityQueue', () => {
    it('liefert die Einträge nach Priorität', () => {
        const queue = new PriorityQueue<number>();
        const values = [5, 1, 4, 1, 9, 2, 6];
        values.forEach((value) => queue.push(value, value));
        expect(values.map(() => queue.pop())).toEqual(values.toSorted((a, b) => a - b));
        expect(queue.pop()).toBeUndefined();
    });
});

describe('Wegfindung', () => {
    const wall = { x: 500, gapBelow: 700 };
    const isBlocked = (x: number, y: number, radius = 0) =>
        x < radius ||
        y < radius ||
        x > WORLD.width - radius ||
        y > WORLD.height - radius ||
        (Math.abs(x - wall.x) < 20 + radius && y < wall.gapBelow + radius);
    const findPath = createPathfinder(isBlocked);

    it('läuft geradeaus, wenn nichts im Weg steht', () => {
        expect(findPath({ x: 100, y: 100 }, { x: 300, y: 100 })).toHaveLength(1);
    });
    it('geht um eine Mauer herum', () => {
        const path = findPath({ x: 300, y: 300 }, { x: 700, y: 300 });
        expect(Math.max(...(path ?? []).map(({ y }) => y))).toBeGreaterThan(wall.gapBelow);
        expect(path?.every(({ x, y }) => !isBlocked(x, y, 10))).toBe(true);
    });
});
