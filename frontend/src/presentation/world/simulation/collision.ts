// Wo darf man laufen? Gebäude, Bäume, Wasser, Brunnen und Weltrand versperren den Weg.
import { distance, distanceToSegment } from '#domain/math.ts';
import { FOUNTAIN, LAKE, PLAYER_RADIUS, ROADS, WORLD } from '../config/layout.ts';
import type { WorldState } from '../state.ts';

const WORLD_EDGE = 16;
/** So weit darf man ans Wasser */
const SHORE = 14;
/** Nur Bäume in der Nähe genau prüfen */
const TREE_REACH = 40;
/** Vor der Fassade darf man etwas näher heran, damit Türen erreichbar sind. */
const FACADE_REACH = 0.4;

export function isInLake(x: number, y: number, padding = 0): boolean {
    const dx = (x - LAKE.x) / (LAKE.radiusX + padding);
    const dy = (y - LAKE.y) / (LAKE.radiusY + padding);
    return dx * dx + dy * dy < 1;
}

export function distanceToRoad(x: number, y: number): number {
    const distances = ROADS.flatMap((road) => road.slice(1).map((end, index) => distanceToSegment(x, y, ...(road[index] ?? end), ...end)));
    return Math.min(...distances);
}

export type CollisionTest = (x: number, y: number, radius?: number) => boolean;

export function createCollisionTest(state: WorldState): CollisionTest {
    const isOutside = (x: number, y: number, radius: number) => {
        const margin = radius + WORLD_EDGE;
        return x < margin || y < margin || x > WORLD.width - margin || y > WORLD.height - margin;
    };
    const hitsBuilding = (x: number, y: number, radius: number) =>
        state.stations.some(
            (station) =>
                x > station.x - radius &&
                x < station.x + station.width + radius &&
                y > station.base - station.depth - radius &&
                y < station.base + radius * FACADE_REACH
        );
    const hitsTree = (x: number, y: number, radius: number) =>
        state.trees.some(
            (tree) =>
                Math.abs(tree.x - x) < TREE_REACH &&
                Math.abs(tree.y - y) < TREE_REACH &&
                distance(x, y, tree.x, tree.y) < tree.trunkRadius + radius
        );
    const hitsProp = (x: number, y: number, radius: number) =>
        state.props.some((prop) => prop.solidRadius > 0 && distance(x, y, prop.x, prop.y) < prop.solidRadius + radius);

    return (x, y, radius = PLAYER_RADIUS) =>
        isOutside(x, y, radius) ||
        hitsBuilding(x, y, radius) ||
        distance(x, y, FOUNTAIN.x, FOUNTAIN.y) < FOUNTAIN.radius + radius ||
        isInLake(x, y, radius - SHORE) ||
        hitsTree(x, y, radius) ||
        hitsProp(x, y, radius);
}
