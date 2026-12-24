// Bestückt die Welt mit Wald, Laternen, Bewohnern, Enten, Wolken und Skill-Sternen.
// Mit festem Zufallsstartwert, damit sie bei jedem Besuch gleich aussieht.
import { distance } from '#domain/math.ts';
import { seededRandom, type RandomSource } from '#domain/random.ts';
import { FOREST, PLAZA, PROPS, RESIDENT_HOMES, ROADS, ROAD_WIDTH, RUNWAY, SKILL_STARS, SPAWN, WORLD } from './config/layout.ts';
import { RESIDENT_LOOKS } from './config/palette.ts';
import { buildingEdges } from './geometry.ts';
import { distanceToRoad, isInLake, type CollisionTest } from './simulation/collision.ts';
import { TREE_VARIANTS } from './sprites/trees.ts';
import type { Station, WorldState } from './state.ts';

const TREE = { minSize: 0.8, sizeRange: 0.5, trunkRadius: 11, pineShare: 0.28, fruitFrom: 0.82, colorShare: 0.33 };
const TREE_GAP = { edge: 10, forest: 34, plaza: 10, lake: 26, runway: 20, roof: 30, building: 10, door: 60, spawn: 70 };
const LAMP = { solidRadius: 5, roadGap: 12, buildingGap: 20, doorGap: 50 };
const SIGNPOST_RADIUS = 8;
const DUCKS = 3;
const CLOUDS = 6;
const STAR_PLACEMENT = { attempts: 12, nudge: 37, radius: 8 };

/** Alle Wegstücke hintereinander; start = Strecke bis zu ihrem Anfang */
const ROAD_SEGMENTS = (() => {
    let start = 0;
    return ROADS.flatMap((road, roadIndex) =>
        road.slice(1).map(([toX, toY], index) => {
            const [fromX, fromY] = road[index] ?? [toX, toY];
            const length = distance(fromX, fromY, toX, toY);
            const segment = { roadIndex, fromX, fromY, toX, toY, length, start };
            start += length;
            return segment;
        })
    );
})();
const ROAD_LENGTH = ROAD_SEGMENTS.reduce((sum, { length }) => sum + length, 0);

const isNear = (point: { x: number; y: number }, x: number, y: number, reach: number) => distance(x, y, point.x, point.y) < reach;

function plantForest(state: WorldState, random: RandomSource): void {
    const { width, height } = WORLD;
    const isOnRunway = (x: number, y: number, gap: number) =>
        x > RUNWAY.x - gap &&
        x < RUNWAY.x + RUNWAY.width + gap &&
        y > RUNWAY.y - gap &&
        y < RUNWAY.y + RUNWAY.height + gap + TREE_GAP.runway;
    const isAtStation = (station: Station, x: number, y: number, gap: number) => {
        const side = gap + TREE_GAP.building;
        const top = buildingEdges(station).roofTop - TREE_GAP.roof;
        return x > station.x - side && x < station.x + station.width + side && y > top && y < station.base + gap + TREE_GAP.door;
    };
    const plant = (x: number, y: number, gap: number) => {
        const isTaken =
            distanceToRoad(x, y) < ROAD_WIDTH / 2 + gap ||
            isNear(PLAZA, x, y, PLAZA.radius + gap + TREE_GAP.plaza) ||
            isInLake(x, y, gap + TREE_GAP.lake) ||
            isOnRunway(x, y, gap) ||
            state.stations.some((station) => isAtStation(station, x, y, gap)) ||
            isNear(SPAWN, x, y, TREE_GAP.spawn) ||
            state.trees.some((tree) => isNear(tree, x, y, FOREST.minGap));
        if (isTaken) return;
        const size = TREE.minSize + random() * TREE.sizeRange;
        const isPine = random() < TREE.pineShare;
        const color = random();
        const leafy = TREE_VARIANTS.leafy[Math.min(2, Math.floor(color / TREE.colorShare))] ?? 'olive';
        state.trees.push({
            x,
            y,
            size,
            trunkRadius: TREE.trunkRadius * size,
            variant: isPine ? 'pine' : color > TREE.fruitFrom ? 'fruit' : leafy
        });
    };
    const jitter = () => random() * 20;

    for (let x = 20; x < width; x += FOREST.edgeStep) {
        plant(x + jitter(), 30 + jitter(), TREE_GAP.edge);
        plant(x + jitter(), height - 40 - jitter(), TREE_GAP.edge);
    }
    for (let y = 80; y < height - 60; y += 60) {
        plant(26 + jitter(), y + jitter(), TREE_GAP.edge);
        plant(width - 30 - jitter(), y + jitter(), TREE_GAP.edge);
    }
    for (let i = 0; i < FOREST.attempts && state.trees.length < FOREST.maxTrees; i++) {
        plant(60 + random() * (width - 120), 80 + random() * (height - 140), TREE_GAP.forest);
    }
}

/** Laternen abwechselnd links und rechts vom Weg */
function placeLamps(state: WorldState): void {
    const blocksBuilding = (x: number, y: number) =>
        state.stations.some(
            (station) =>
                x > station.x - LAMP.buildingGap &&
                x < station.x + station.width + LAMP.buildingGap &&
                y > station.base - station.depth - LAMP.buildingGap &&
                y < station.base + LAMP.doorGap
        );
    for (const { roadIndex, fromX, fromY, toX, toY, length } of ROAD_SEGMENTS) {
        const count = Math.floor(length / PROPS.lampSpacing);
        const offset = (ROAD_WIDTH / 2 + LAMP.roadGap) / length;
        for (let lamp = 1; lamp <= count; lamp++) {
            const share = lamp / (count + 1);
            const side = (lamp + roadIndex) % 2 ? 1 : -1;
            const x = fromX + (toX - fromX) * share - (toY - fromY) * side * offset;
            const y = fromY + (toY - fromY) * share + (toX - fromX) * side * offset;
            if (!blocksBuilding(x, y)) state.props.push({ kind: 'lamp', x, y, solidRadius: LAMP.solidRadius });
        }
    }
}

/** Verteilt die Skill-Sterne gleichmäßig über alle Wege, aber nicht direkt vor Türen. */
function placeSkillStars(state: WorldState, labels: readonly string[], collected: readonly string[], isBlocked: CollisionTest): void {
    const shown = labels.slice(0, SKILL_STARS.max);
    const isFree = (x: number, y: number) =>
        !state.stations.some(({ door }) => isNear(door, x, y, SKILL_STARS.minDoorDistance)) &&
        !isBlocked(x, y, STAR_PLACEMENT.radius) &&
        !isNear(SPAWN, x, y, SKILL_STARS.minSpawnDistance);
    shown.forEach((label, index) => {
        let position = ((index + 0.5) / shown.length) * ROAD_LENGTH;
        for (let attempt = 0; attempt < STAR_PLACEMENT.attempts; attempt++) {
            const segment = ROAD_SEGMENTS.find(({ start, length }) => position <= start + length);
            if (!segment) return;
            const share = (position - segment.start) / segment.length;
            const x = segment.fromX + (segment.toX - segment.fromX) * share;
            const y = segment.fromY + (segment.toY - segment.fromY) * share;
            if (isFree(x, y)) {
                state.skillStars.push({ x, y, label, collected: collected.includes(label), phase: index });
                return;
            }
            position = (position + STAR_PLACEMENT.nudge) % ROAD_LENGTH;
        }
    });
}

export interface WorldContent {
    /** Beschriftungen der Skill-Sterne */
    skills: readonly string[];
    collectedSkills: readonly string[];
}

export function populateWorld(state: WorldState, { skills, collectedSkills }: WorldContent, isBlocked: CollisionTest): void {
    const random = seededRandom(FOREST.seed);
    plantForest(state, random);
    placeLamps(state);
    state.props.push({ kind: 'signpost', ...PROPS.signpost, solidRadius: SIGNPOST_RADIUS });
    for (const bench of PROPS.benches) state.props.push({ kind: 'bench', ...bench, solidRadius: 0 });
    state.props.push({ kind: 'dock', ...PROPS.dock, solidRadius: 0 });
    RESIDENT_HOMES.forEach(([x, y], index) => {
        const look = RESIDENT_LOOKS[index % RESIDENT_LOOKS.length];
        if (!look) return;
        const home = { x, y };
        state.residents.push({
            ...home,
            home,
            target: home,
            look,
            dir: 'down',
            walk: 0,
            moving: false,
            pauseLeft: 1 + index,
            nextFact: index,
            silentFor: 0
        });
    });
    for (let i = 0; i < DUCKS; i++) state.ducks.push({ angle: i * 2.1, orbit: 0.55 + i * 0.12, speed: 0.06 + i * 0.015 });
    for (let i = 0; i < CLOUDS; i++) {
        state.clouds.push({
            x: random() * WORLD.width,
            y: random() * WORLD.height,
            radiusX: 160 + random() * 160,
            radiusY: 70 + random() * 60,
            speed: 6 + random() * 8
        });
    }
    placeSkillStars(state, skills, collectedSkills, isBlocked);
}
