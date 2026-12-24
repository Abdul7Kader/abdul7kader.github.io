// Bewegtes auf dem See: Wellen, Enten und ein Paddler.
import { fillEllipse, fillPolygon, setStroke, type Context } from '../../canvas/shapes.ts';
import { LAKE } from '../config/layout.ts';
import type { Box } from '../geometry.ts';
import type { Duck } from '../state.ts';

const DUCK = { body: '#ffd23f', beak: '#ff8a3d', eye: '#222', wake: 'rgba(255,255,255,0.35)' };
const PADDLER = { board: '#ff8a3d', shirt: '#2ec4b6', skin: '#e0ac69', orbit: 0.45, speed: 0.12 };
const WAVES = 9;

export const LAKE_BOX: Box = [LAKE.x - LAKE.radiusX, LAKE.y - LAKE.radiusY - 30, LAKE.x + LAKE.radiusX, LAKE.y + LAKE.radiusY];

const onLake = (angle: number, shareX: number, shareY = shareX) => ({
    x: LAKE.x + Math.cos(angle) * LAKE.radiusX * shareX,
    y: LAKE.y + Math.sin(angle) * LAKE.radiusY * shareY
});

function drawDuck(c: Context, { angle, orbit }: Duck): void {
    const { x, y } = onLake(angle, orbit);
    const facing = Math.sin(angle) < 0 ? 1 : -1;
    fillEllipse(c, DUCK.wake, x, y + 4, 14, 4);
    fillEllipse(c, DUCK.body, x, y, 10, 6);
    fillEllipse(c, DUCK.body, x + facing * 8, y - 6, 5, 5);
    fillPolygon(c, DUCK.beak, [x + facing * 12, y - 6], [x + facing * 17, y - 5], [x + facing * 12, y - 3]);
    fillEllipse(c, DUCK.eye, x + facing * 9, y - 7, 1, 1);
}

function drawPaddler(c: Context, time: number): void {
    const angle = time * PADDLER.speed;
    const { x, y } = onLake(angle, PADDLER.orbit);
    fillEllipse(c, PADDLER.board, x, y, 30, 7, angle + Math.PI / 2);
    fillEllipse(c, PADDLER.shirt, x, y - 10, 5, 8);
    fillEllipse(c, PADDLER.skin, x, y - 20, 4.5, 4.5);
}

export function drawLakeLife(c: Context, ducks: readonly Duck[], time: number, waveColor: string): void {
    setStroke(c, waveColor, 2);
    for (let i = 0; i < WAVES; i++) {
        const { x, y: calm } = onLake(i * 0.7 + 1, 0.25 + (i % 4) * 0.17, 0.25 + (i % 3) * 0.2);
        const y = calm + Math.sin(time + i) * 3;
        c.beginPath();
        c.moveTo(x - 12, y);
        c.quadraticCurveTo(x - 6, y - 4, x, y);
        c.quadraticCurveTo(x + 6, y + 4, x + 12, y);
        c.stroke();
    }
    for (const duck of ducks) drawDuck(c, duck);
    drawPaddler(c, time);
}
