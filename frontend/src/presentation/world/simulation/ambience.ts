// Leben im Hintergrund: Enten, Wolken, Vögel, Flugzeug, Brunnen, Glitzern am Finale und der Roboter-Begleiter.
import { FINALE } from '#shared/contracts/chapters.ts';
import { lerp } from '#domain/math.ts';
import { randomBetween } from '#domain/random.ts';
import { FOUNTAIN, WORLD } from '../config/layout.ts';
import type { WorldState } from '../state.ts';
import type { ParticleSystem } from './particles.ts';

const BIRDS = { perSecond: 0.05, maxFlocks: 2, minSpeed: 110, maxSpeed: 150, climb: 8, edge: 100, minCount: 3, extra: 3 };
const PLANE = { flight: 9, minPause: 26, maxPause: 36 };
const FOUNTAIN_DROPS_PER_SECOND = 14;
const FINALE_GLINTS_PER_SECOND = 6;
const ROBOT = { behind: 38, below: 14, speed: 3 };
const DANCE = { seconds: 4.5, speed: 6, sway: 12, hop: 14, tilt: 0.35 };

const happens = (perSecond: number, dt: number): boolean => Math.random() < perSecond * dt;

function updateSky(state: WorldState, dt: number): void {
    for (const cloud of state.clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x - cloud.radiusX > WORLD.width) cloud.x = -cloud.radiusX;
    }
    if (state.birds.length < BIRDS.maxFlocks && happens(BIRDS.perSecond, dt)) {
        state.birds.push({
            x: -BIRDS.edge,
            y: randomBetween(200, WORLD.height - 200),
            speed: randomBetween(BIRDS.minSpeed, BIRDS.maxSpeed),
            count: BIRDS.minCount + Math.floor(Math.random() * BIRDS.extra)
        });
    }
    for (const flock of state.birds) {
        flock.x += flock.speed * dt;
        flock.y -= BIRDS.climb * dt;
    }
    state.birds = state.birds.filter(({ x }) => x < WORLD.width + BIRDS.edge);
}

function updatePlane({ plane }: WorldState, dt: number): void {
    if (plane.flightTime === null) {
        plane.nextStartIn -= dt;
        if (plane.nextStartIn <= 0) plane.flightTime = 0;
        return;
    }
    plane.flightTime += dt;
    if (plane.flightTime <= PLANE.flight) return;
    plane.flightTime = null;
    plane.nextStartIn = randomBetween(PLANE.minPause, PLANE.maxPause);
}

/** Bit schwebt der Spielfigur hinterher und tanzt, wenn es etwas zu feiern gibt. */
function updateRobot({ robot, player, time }: WorldState, dt: number): void {
    const share = Math.min(1, dt * ROBOT.speed);
    robot.x = lerp(robot.x, player.x + (player.dir === 'left' ? ROBOT.behind : -ROBOT.behind), share);
    robot.y = lerp(robot.y, player.y + ROBOT.below, share);
    const swing = time < robot.danceUntil ? Math.sin(time * DANCE.speed) : 0;
    robot.sway = swing * DANCE.sway;
    robot.tilt = swing * DANCE.tilt;
    robot.hop = time < robot.danceUntil ? Math.abs(Math.sin(time * DANCE.speed * 2)) * DANCE.hop : 0;
}

export function startDance(state: WorldState): void {
    state.robot.danceUntil = state.time + DANCE.seconds;
}

export function updateAmbience(state: WorldState, dt: number, particles: ParticleSystem, isFinaleOpen: boolean): void {
    for (const duck of state.ducks) duck.angle += duck.speed * dt;
    updateSky(state, dt);
    updatePlane(state, dt);
    updateRobot(state, dt);
    if (happens(FOUNTAIN_DROPS_PER_SECOND, dt)) particles.drop(FOUNTAIN);
    const finale = state.stations.find(({ id }) => id === FINALE);
    if (isFinaleOpen && finale && happens(FINALE_GLINTS_PER_SECOND, dt)) {
        particles.glint({ x: finale.x + Math.random() * finale.width, y: finale.base - Math.random() * (finale.height + finale.depth) });
    }
}
