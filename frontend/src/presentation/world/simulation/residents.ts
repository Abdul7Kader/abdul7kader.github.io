// Bewohner: schlendern um ihr Zuhause; kommt die Spielfigur näher, bleiben sie stehen und erzählen etwas.
import { distance, TAU } from '#domain/math.ts';
import { randomBetween } from '#domain/random.ts';
import type { Resident, WorldState } from '../state.ts';
import type { CollisionTest } from './collision.ts';
import { directionOf } from './direction.ts';

const STROLL = { minRadius: 30, maxRadius: 120, speed: 55, minPause: 2, maxPause: 6, stepRate: 9, attempts: 8, arrive: 3 };
const TALK = { distance: 95, silence: 9 };
const BODY = { target: 14, walking: 12 };

function chooseTarget(resident: Resident, isBlocked: CollisionTest): void {
    for (let attempt = 0; attempt < STROLL.attempts; attempt++) {
        const angle = Math.random() * TAU;
        const radius = randomBetween(STROLL.minRadius, STROLL.maxRadius);
        const target = { x: resident.home.x + Math.cos(angle) * radius, y: resident.home.y + Math.sin(angle) * radius };
        if (isBlocked(target.x, target.y, BODY.target)) continue;
        resident.target = target;
        resident.moving = true;
        return;
    }
}

function stroll(resident: Resident, dt: number, isBlocked: CollisionTest): void {
    resident.pauseLeft -= dt;
    if (resident.pauseLeft <= 0 && !resident.moving) {
        chooseTarget(resident, isBlocked);
        resident.pauseLeft = randomBetween(STROLL.minPause, STROLL.maxPause);
    }
    if (!resident.moving) return;
    const dx = resident.target.x - resident.x;
    const dy = resident.target.y - resident.y;
    const remaining = Math.hypot(dx, dy);
    const x = resident.x + (dx / remaining) * STROLL.speed * dt;
    const y = resident.y + (dy / remaining) * STROLL.speed * dt;
    if (remaining < STROLL.arrive || isBlocked(x, y, BODY.walking)) {
        resident.moving = false;
        return;
    }
    Object.assign(resident, { x, y, dir: directionOf(dx, dy) });
}

export function updateResidents(
    state: WorldState,
    dt: number,
    isBlocked: CollisionTest,
    facts: readonly string[],
    say: (resident: Resident, text: string) => void
): void {
    const { player, residents, isPreview } = state;
    for (const resident of residents) {
        resident.silentFor -= dt;
        if (!isPreview && distance(resident.x, resident.y, player.x, player.y) < TALK.distance) {
            resident.moving = false;
            resident.dir = directionOf(player.x - resident.x, player.y - resident.y);
            const fact = facts[resident.nextFact % facts.length];
            if (resident.silentFor <= 0 && fact) {
                say(resident, fact);
                resident.nextFact += residents.length; // jeder erzählt eine andere Tatsache
                resident.silentFor = TALK.silence;
            }
        } else {
            stroll(resident, dt, isBlocked);
        }
        resident.walk = resident.moving ? resident.walk + dt * STROLL.stepRate : 0;
    }
}
