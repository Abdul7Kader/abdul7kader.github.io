// Bewegung der Spielfigur: frei per Tastatur/Joystick oder auf einem gefundenen Weg.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import type { Point } from '#domain/math.ts';
import type { Player } from '../state.ts';
import type { CollisionTest } from './collision.ts';
import { directionOf } from './direction.ts';
import type { ParticleSystem } from './particles.ts';

const SPEED = 235;
const ARRIVE_DISTANCE = 6;
const STEP_RATE = 13;
/** So lange darf die Figur unterwegs hängen bleiben, bevor sie aufgibt */
const MAX_STUCK_FRAMES = 40;
const MIN_PROGRESS = 0.2;
const DUST_PER_SECOND = 9;
const DEAD_ZONE = 0.05;

export function stopWalking(player: Player): void {
    player.path = null;
    player.destination = null;
    player.stuckFrames = 0;
}

/** Richtung zum nächsten Wegpunkt; am Ende des Wegs wird das Ziel gemeldet. */
function followPath(player: Player, onArrive: (chapter: ChapterId) => void): Point {
    const waypoint = player.path?.[0];
    if (!waypoint) return { x: 0, y: 0 };
    const dx = waypoint.x - player.x;
    const dy = waypoint.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= ARRIVE_DISTANCE) return { x: dx / distance, y: dy / distance };
    player.path?.shift();
    if (!player.path?.length) {
        const { destination } = player;
        stopWalking(player);
        if (destination) {
            player.dir = 'up';
            onArrive(destination);
        }
    }
    return { x: 0, y: 0 };
}

interface PlayerContext {
    isBlocked: CollisionTest;
    particles: ParticleSystem;
    onArrive: (chapter: ChapterId) => void;
}

/** steering: gewünschte Richtung aus den Eingaben, Länge 0–1 */
export function updatePlayer(player: Player, steering: Point, dt: number, { isBlocked, particles, onArrive }: PlayerContext): void {
    const isSteered = steering.x !== 0 || steering.y !== 0;
    if (isSteered) stopWalking(player);
    const { x, y } = isSteered ? steering : followPath(player, onArrive);
    const strength = Math.hypot(x, y);
    player.moving = strength > DEAD_ZONE;
    if (!player.moving) {
        if (!player.path) player.walk = 0;
        return;
    }
    const directionX = x / strength;
    const directionY = y / strength;
    const step = SPEED * dt * Math.min(1, strength);
    const before = { x: player.x, y: player.y };
    if (!isBlocked(player.x + directionX * step, player.y)) player.x += directionX * step;
    if (!isBlocked(player.x, player.y + directionY * step)) player.y += directionY * step;
    const isStuck = Math.hypot(player.x - before.x, player.y - before.y) < step * MIN_PROGRESS;
    player.stuckFrames = player.path && isStuck ? player.stuckFrames + 1 : 0;
    if (player.stuckFrames > MAX_STUCK_FRAMES) stopWalking(player);
    player.walk += dt * STEP_RATE;
    player.dir = directionOf(directionX, directionY);
    if (Math.random() < dt * DUST_PER_SECOND) particles.dust(player, -directionX * 20);
}
