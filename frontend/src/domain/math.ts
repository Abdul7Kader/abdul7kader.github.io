// Kleine Rechenhelfer für Welt, Spiele und Oberfläche.

export interface Point {
    x: number;
    y: number;
}

export const TAU = Math.PI * 2;
export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
export const lerp = (from: number, to: number, progress: number): number => from + (to - from) * progress;
export const distance = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(ax - bx, ay - by);
/** Kubisches Ausklingen (0…1 → 0…1) */
export const easeOut = (progress: number): number => 1 - (1 - clamp(progress, 0, 1)) ** 3;

/** Abstand eines Punktes zu einer Strecke */
export function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const along = lengthSquared ? clamp(((px - ax) * dx + (py - ay) * dy) / lengthSquared, 0, 1) : 0;
    return Math.hypot(px - (ax + along * dx), py - (ay + along * dy));
}
