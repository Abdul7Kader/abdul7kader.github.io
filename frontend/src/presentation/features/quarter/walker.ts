// Spielfigur im Viertel: läuft frei, folgt dem Finger oder geht einen Weg über die Straßen ab.
import type { Point } from '#domain/math.ts';
import { drawPerson, type Person } from '../../world/sprites/people.ts';
import { PLAYER_LOOK } from '../../world/config/palette.ts';
import { directionOf } from '../../world/simulation/direction.ts';
import type { Context } from '../../canvas/shapes.ts';
import { START } from './layout.ts';
import { findRoute } from './routes.ts';

const SCALE = 0.62;
const SPEED = 210;
const STEP_RATE = 11;
/** So nah am Finger bleibt die Figur stehen */
const FOLLOW_DISTANCE = 10;
const ARRIVE_DISTANCE = 4;
export const WALKER_RADIUS = 9;

interface Route {
    points: Point[];
    onArrive: (() => void) | undefined;
}

export class Walker implements Point, Person {
    x = START.x;
    y = START.y;
    readonly look = PLAYER_LOOK;
    dir: Person['dir'] = 'right';
    moving = false;
    walk = 0;
    /** Hat der Besucher die Figur schon bewegt? */
    hasMoved = false;
    private route: Route | null = null;
    private leadTo: Point | null = null;
    private readonly isBlocked: (x: number, y: number) => boolean;

    constructor(isBlocked: (x: number, y: number) => boolean) {
        this.isBlocked = isBlocked;
    }

    get isBusy(): boolean {
        return this.moving || this.route !== null || this.leadTo !== null;
    }

    walkTo(target: Point, onArrive?: () => void): void {
        this.release();
        this.route = { points: findRoute(this, target), onArrive };
        this.hasMoved = true;
    }

    /** Ohne Animation direkt ans Ziel */
    jumpTo({ x, y }: Point): void {
        this.release();
        Object.assign(this, { x, y, hasMoved: true });
    }

    /** Folgt einem Punkt, solange gezogen wird. */
    follow(point: Point): void {
        this.route = null;
        this.leadTo = point;
        this.hasMoved = true;
    }

    release(): void {
        this.leadTo = null;
    }

    /** steering: Richtung aus der Tastatur, (0, 0) = keine */
    update(steering: Point, dt: number): void {
        const isSteered = steering.x !== 0 || steering.y !== 0;
        if (isSteered) {
            this.route = null;
            this.hasMoved = true;
        }
        const heading = isSteered ? steering : (this.headingToFinger() ?? this.headingAlongRoute(dt));
        const length = Math.hypot(heading.x, heading.y);
        this.moving = length > 0;
        if (!this.moving) {
            if (!this.route) this.dir = 'down';
            return;
        }
        this.dir = directionOf(heading.x, heading.y);
        this.walk += dt * STEP_RATE;
        const step = (SPEED * dt) / length;
        if (!this.move(heading.x * step, heading.y * step)) {
            this.moving = false;
            this.route = null;
        }
    }

    draw(c: Context, time: number): void {
        c.save();
        c.translate(this.x, this.y);
        c.scale(SCALE, SCALE);
        drawPerson(c, 0, 0, this, time);
        c.restore();
    }

    private move(dx: number, dy: number): boolean {
        const canMoveX = dx !== 0 && !this.isBlocked(this.x + dx, this.y);
        if (canMoveX) this.x += dx;
        const canMoveY = dy !== 0 && !this.isBlocked(this.x, this.y + dy);
        if (canMoveY) this.y += dy;
        return canMoveX || canMoveY;
    }

    private headingToFinger(): Point | null {
        if (!this.leadTo) return null;
        const heading = { x: this.leadTo.x - this.x, y: this.leadTo.y - this.y };
        return Math.hypot(heading.x, heading.y) > FOLLOW_DISTANCE ? heading : { x: 0, y: 0 };
    }

    private headingAlongRoute(dt: number): Point {
        const next = this.route?.points[0];
        if (!this.route || !next) return { x: 0, y: 0 };
        const heading = { x: next.x - this.x, y: next.y - this.y };
        if (Math.hypot(heading.x, heading.y) > Math.max(ARRIVE_DISTANCE, SPEED * dt)) return heading;
        this.x = next.x;
        this.y = next.y;
        this.route.points.shift();
        if (!this.route.points.length) {
            const { onArrive } = this.route;
            this.route = null;
            onArrive?.();
        }
        return { x: 0, y: 0 };
    }
}
