import type { StationLayout } from './config/layout.ts';

/** Rechteck in Welteinheiten */
export type Box = readonly [left: number, top: number, right: number, bottom: number];

export const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export const offsetBox = ([left, top, right, bottom]: Box, x: number, y: number): Box => [x + left, y + top, x + right, y + bottom];

/** Waagerechte Kanten eines Gebäudes: Oberkante der Fassade und hintere Dachkante */
export function buildingEdges({ base, height, depth }: StationLayout): { facadeTop: number; roofTop: number } {
    return { facadeTop: base - height, roofTop: base - height - depth };
}
