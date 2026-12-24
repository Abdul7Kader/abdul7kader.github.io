import type { Direction } from '../sprites/people.ts';

/** Blickrichtung zu einer Bewegung */
export function directionOf(dx: number, dy: number): Direction {
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
}
