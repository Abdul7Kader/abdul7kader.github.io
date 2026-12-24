// Vertrag und gemeinsame Bauteile der Gebäude.
import type { Translator } from '#application/i18n/translator.ts';
import { fillEllipse, fillRect, fillRoundedRect, type Context, type Paint } from '../../../canvas/shapes.ts';
import type { StationLayout } from '../../config/layout.ts';
import { buildingEdges, type Box } from '../../geometry.ts';

/** Beschriftungen und Anzeigen, die sich ändern können */
export interface SignContent {
    t: Translator;
    company: string;
    /** GitHub-Beiträge der letzten Wochen als Stufen 0–4, ältester Tag zuerst */
    activityLevels: readonly number[];
}

export interface BuildingSprite {
    /** Platz um das Gebäude, den die Zeichnung zusätzlich braucht */
    padding: { left: number; right: number; top: number; bottom: number };
    /** Unbewegliche Teile – werden einmal in ein Bild gezeichnet */
    paint: (c: Context, station: StationLayout, signs: SignContent) => void;
    /** Leuchtendes – kommt nach der Nacht-Abdunklung und bleibt deshalb hell */
    glow?: (c: Context, station: StationLayout, signs: SignContent) => void;
    /** Kleine bewegte Details, in jedem Bild gezeichnet; box begrenzt sie für die Verdeckung */
    animation?: {
        box: (station: StationLayout) => Box;
        draw: (c: Context, station: StationLayout, time: number, still: boolean) => void;
    };
}

export type Gradient = readonly [string, string];

const SHADOW = 'rgba(25,50,20,0.22)';
const WINDOW = { inset: 0.18, share: 0.64, shine: 'rgba(255,255,255,0.35)', light: 'rgba(255,230,140,0.55)' };
const DOOR = { step: 'rgba(0,0,0,0.18)', shine: 'rgba(255,255,255,0.25)', knob: '#ffd36b' };

export const centerX = ({ x, width }: StationLayout): number => x + width / 2;
export const blink = (time: number, speed: number): boolean => Math.sin(time * speed) > 0;

export function groundShadow(c: Context, { x, width, base }: StationLayout, depth = 30): void {
    fillRoundedRect(c, SHADOW, x + 12, base - depth, width + 10, depth + 14, 12);
}

export interface WindowGrid {
    x: number;
    y: number;
    width: number;
    height: number;
    columns: number;
    rows: number;
}

function forEachWindow(
    { x, y, width, height, columns, rows }: WindowGrid,
    draw: (x: number, y: number, width: number, height: number, column: number, row: number) => void
): void {
    const cellWidth = width / columns,
        cellHeight = height / rows;
    for (let column = 0; column < columns; column++) {
        for (let row = 0; row < rows; row++) {
            const left = x + (column + WINDOW.inset) * cellWidth,
                top = y + (row + WINDOW.inset) * cellHeight;
            draw(left, top, cellWidth * WINDOW.share, cellHeight * WINDOW.share, column, row);
        }
    }
}

export function drawWindows(c: Context, grid: WindowGrid, color: string): void {
    forEachWindow(grid, (x, y, width, height) => {
        fillRoundedRect(c, color, x, y, width, height, 2);
        fillRect(c, WINDOW.shine, x + 2, y + 2, width * 0.3, height - 4);
    });
}

/** Nur die Lichter: Welche Fenster leuchten, wechselt alle zwei Sekunden. */
export function drawWindowLights(c: Context, grid: WindowGrid, time: number): void {
    const phase = Math.floor(time / 2);
    forEachWindow(grid, (x, y, width, height, column, row) => {
        if ((column * 7 + row * 3 + phase) % 9 === 0) fillRoundedRect(c, WINDOW.light, x, y, width, height, 2);
    });
}

export function drawDoor(c: Context, x: number, base: number, color: string, width = 34, height = 44): void {
    fillRect(c, DOOR.step, x - width / 2 - 6, base - 4, width + 12, 6);
    fillRoundedRect(c, color, x - width / 2, base - height, width, height, [10, 10, 2, 2]);
    fillRoundedRect(c, DOOR.shine, x - width / 2 + 4, base - height + 5, width / 2 - 6, height - 10, 6);
    fillEllipse(c, DOOR.knob, x + width / 2 - 7, base - height / 2, 2.4, 2.4);
}

export function linearGradient(
    c: Context,
    from: readonly [number, number],
    to: readonly [number, number],
    colors: readonly string[]
): Paint {
    const gradient = c.createLinearGradient(...from, ...to);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    return gradient;
}

/** Quader: Fassade mit Verlauf und Dach von oben */
export function drawBlock(c: Context, station: StationLayout, wall: Gradient, roof: Gradient): void {
    const { x, width, base, depth, height } = station;
    const { facadeTop, roofTop } = buildingEdges(station);
    groundShadow(c, station, depth * 0.3);
    fillRect(c, linearGradient(c, [0, facadeTop], [0, base], wall), x, facadeTop, width, height);
    fillRect(c, 'rgba(0,0,0,0.12)', x, base - 8, width, 8);
    fillRoundedRect(c, roof[0], x - 8, roofTop, width + 16, depth + 4, 6);
    fillRect(c, roof[1], x - 8, facadeTop - 6, width + 16, 12);
    fillRect(c, 'rgba(255,255,255,0.18)', x - 4, roofTop + 4, width + 8, 5);
    fillRect(c, 'rgba(0,0,0,0.16)', x, facadeTop + 6, width, 6);
}

/** Wehende Fahne: Tuch rechts vom Mast */
export function drawWavingCloth(c: Context, color: string, x: number, top: number, length: number, wave: number): void {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, top);
    c.quadraticCurveTo(x + length / 2, top + wave, x + length, top + 4);
    c.lineTo(x + length, top + 18);
    c.quadraticCurveTo(x + length / 2, top + 14 + wave, x, top + 16);
    c.fill();
}
