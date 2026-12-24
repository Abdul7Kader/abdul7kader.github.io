import { clamp, lerp, type Point } from '#domain/math.ts';
import { CAMERA, WORLD } from '../config/layout.ts';
import type { WorldState } from '../state.ts';

export interface VisibleSize {
    width: number;
    height: number;
}

/** Langsamer Schwenk über die Welt hinter dem Startbildschirm */
const PREVIEW = { radiusX: 700, radiusY: 360, speedX: 0.08, speedY: 0.11 };
const SETTLED = 0.5;

const limit = (position: number, visible: number, total: number): number =>
    visible >= total ? (total - visible) / 2 : clamp(position, 0, total - visible);

/** Ausschnitt mit (x, y) in der Mitte, der nicht über den Weltrand hinausragt */
export const centerOn = ({ x, y }: Point, view: VisibleSize): Point => ({
    x: limit(x - view.width / 2, view.width, WORLD.width),
    y: limit(y - view.height / 2, view.height, WORLD.height)
});

/** Bewegt die Kamera und meldet, ob sie noch unterwegs ist. */
export function updateCamera({ camera, player, time, isPreview }: WorldState, view: VisibleSize, dt: number): boolean {
    const focus = isPreview
        ? {
              x: WORLD.width / 2 + Math.cos(time * PREVIEW.speedX) * PREVIEW.radiusX,
              y: WORLD.height / 2 + Math.sin(time * PREVIEW.speedY) * PREVIEW.radiusY
          }
        : { x: player.x, y: player.y - CAMERA.lookAhead };
    const target = centerOn(focus, view);
    const share = Math.min(1, dt * (isPreview ? CAMERA.previewLerp : CAMERA.followLerp));
    camera.x = lerp(camera.x, target.x, share);
    camera.y = lerp(camera.y, target.y, share);
    const isMoving = isPreview || Math.abs(camera.x - target.x) + Math.abs(camera.y - target.y) > SETTLED;
    if (!isMoving) Object.assign(camera, target); // einrasten, damit die vorgezeichnete Umgebung gültig bleibt
    return isMoving;
}
