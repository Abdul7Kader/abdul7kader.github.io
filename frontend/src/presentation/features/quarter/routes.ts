// Wege über die Straßen: kürzester Weg im Netz der Kreuzungen (Dijkstra).
import { distance, type Point } from '#domain/math.ts';
import { nearestRoadPoint, ROAD_X, ROAD_Y } from './layout.ts';

const CROSSROADS: readonly Point[] = ROAD_X.flatMap((x) => ROAD_Y.map((y) => ({ x, y })));
const SAME_SPOT = 1;

const isSameSpot = (a: Point, b: Point): boolean => distance(a.x, a.y, b.x, b.y) < SAME_SPOT;
/** Zwei Punkte sind direkt verbunden, wenn sie auf derselben Straße liegen. */
const areOnSameRoad = (a: Point, b: Point): boolean =>
    (Math.abs(a.x - b.x) < SAME_SPOT && ROAD_X.some((x) => Math.abs(x - a.x) < SAME_SPOT)) ||
    (Math.abs(a.y - b.y) < SAME_SPOT && ROAD_Y.some((y) => Math.abs(y - a.y) < SAME_SPOT));

interface Node {
    point: Point;
    cost: number;
    previous: Node | null;
}

function shortestPath(start: Point, goal: Point): Point[] {
    const goalNode: Node = { point: goal, cost: Infinity, previous: null };
    const startNode: Node = { point: start, cost: 0, previous: null };
    const open = new Set<Node>([startNode, goalNode, ...CROSSROADS.map((point) => ({ point, cost: Infinity, previous: null }))]);
    while (open.has(goalNode)) {
        const current = [...open].reduce((best, node) => (node.cost < best.cost ? node : best));
        open.delete(current);
        for (const node of open) {
            const cost = current.cost + distance(current.point.x, current.point.y, node.point.x, node.point.y);
            if (cost < node.cost && areOnSameRoad(current.point, node.point)) Object.assign(node, { cost, previous: current });
        }
    }
    const path: Point[] = [];
    for (let node: Node | null = goalNode; node; node = node.previous) path.unshift(node.point);
    return path;
}

/** Weg von from zu einem beliebigen Punkt: zur Straße, über die Straßen, zum Ziel */
export function findRoute(from: Point, to: Point): Point[] {
    const points = [...shortestPath(nearestRoadPoint(from), nearestRoadPoint(to)), to];
    return points.filter((point, index) => {
        const before = points[index - 1];
        return !before || !isSameSpot(point, before);
    });
}
