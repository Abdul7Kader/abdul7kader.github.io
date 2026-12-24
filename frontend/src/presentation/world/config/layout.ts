// Aufbau der Spielwelt (alle Angaben in Welteinheiten; 1 Einheit ≈ 1 CSS-Pixel bei Zoom 1).
// Wer die Welt umbauen möchte, ändert nur diese Datei.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import type { Point } from '#domain/math.ts';
import type { Coordinates } from '../../canvas/shapes.ts';

/** Größe der ganzen Welt */
export const WORLD = { width: 2600, height: 1800 };

export type BuildingStyle = 'airport' | 'school' | 'career' | 'lab' | 'construction' | 'boathouse' | 'finale';

/** Gebäude eines Kapitels */
export interface StationLayout {
    id: ChapterId;
    /** Zeichenfunktion, siehe sprites/buildings */
    style: BuildingStyle;
    /** linke Kante */
    x: number;
    /** Unterkante (Boden vor der Tür) */
    base: number;
    width: number;
    /** Tiefe der Dachfläche (Draufsicht) */
    depth: number;
    /** Höhe der Fassade */
    height: number;
}
export const STATIONS: readonly StationLayout[] = [
    { id: 'arrival', style: 'airport', x: 160, base: 1470, width: 360, depth: 120, height: 96 },
    { id: 'school', style: 'school', x: 330, base: 760, width: 380, depth: 130, height: 120 },
    { id: 'career', style: 'career', x: 900, base: 560, width: 360, depth: 110, height: 190 },
    { id: 'lab', style: 'lab', x: 1500, base: 620, width: 320, depth: 120, height: 116 },
    { id: 'projects', style: 'construction', x: 1500, base: 1400, width: 320, depth: 120, height: 86 },
    { id: 'lake', style: 'boathouse', x: 1900, base: 1420, width: 240, depth: 90, height: 80 },
    { id: 'finale', style: 'finale', x: 2060, base: 470, width: 340, depth: 120, height: 146 }
];
/** Die Tür liegt mittig unter dem Gebäude, so weit davor: */
export const DOOR_OFFSET_Y = 30;
/** So nah muss die Spielfigur an der Tür sein, um eintreten zu können */
export const DOOR_REACH = 62;
/** Abstand, ab dem ein Klick auf die Minimap eine Station statt eines Punktes ansteuert */
export const MINIMAP_SNAP = 190;

/** Wege als Linienzüge */
export const ROADS: readonly (readonly Coordinates[])[] = [
    [
        [340, 1500],
        [340, 1560],
        [770, 1560],
        [770, 1420]
    ], // Flughafen → Kreuzung
    [
        [770, 1420],
        [1010, 1420],
        [1250, 1080]
    ], // → Marktplatz
    [
        [1120, 950],
        [520, 950],
        [520, 780]
    ], // Marktplatz → Bildungsweg
    [
        [1250, 820],
        [1250, 690],
        [1080, 690],
        [1080, 580]
    ], // → Business-Viertel
    [
        [1250, 690],
        [1660, 690],
        [1660, 640]
    ], // → Tech-Lab
    [
        [1380, 950],
        [1440, 950],
        [1440, 1490],
        [1660, 1490],
        [1660, 1420]
    ], // → Projekt-Baustelle
    [
        [1660, 1490],
        [2020, 1490],
        [2020, 1440]
    ], // → Bootshaus
    [
        [1660, 690],
        [1960, 690],
        [1960, 545],
        [2230, 545],
        [2230, 490]
    ], // → Finale auf dem Hügel
    [
        [2020, 1490],
        [2300, 1490],
        [2420, 1300],
        [2470, 1180]
    ] // Rundweg am See
];
export const ROAD_WIDTH = 62;

export const PLAZA = { x: 1250, y: 950, radius: 138 };
export const FOUNTAIN = { x: 1250, y: 950, radius: 54 };
export const LAKE = { x: 2260, y: 1000, radiusX: 235, radiusY: 170 };
export const HILL = { x: 2230, y: 410, radiusX: 380, radiusY: 220 };
export const RUNWAY = { x: 90, y: 1612, width: 940, height: 74 };
export const SPAWN: Point = { x: 340, y: 1565 };

/** Startpunkte der Bewohner (jeder läuft in seiner Umgebung herum) */
export const RESIDENT_HOMES: readonly Coordinates[] = [
    [1150, 1080],
    [1330, 640],
    [960, 1500],
    [1880, 1300],
    [600, 1000]
];

/** Dekoration */
export const PROPS = {
    signpost: { x: PLAZA.x + 112, y: PLAZA.y + 110 },
    benches: [
        { x: PLAZA.x - 100, y: PLAZA.y - 116 },
        { x: PLAZA.x + 100, y: PLAZA.y - 116 }
    ],
    parkedPlane: { x: 860, y: 1650 },
    dock: { x: 2190, y: 1150 },
    lampSpacing: 240 // eine Laterne etwa alle 240 Einheiten Weg
};

/** Bäume */
export const FOREST = { maxTrees: 260, attempts: 900, edgeStep: 58, minGap: 46, seed: 20141031 };

/** So breit ist die Spielfigur für Kollisionen */
export const PLAYER_RADIUS = 13;

/** Kamera und Zoom (abhängig von der Bildschirmgröße) */
export const CAMERA = { zoomDivisor: 1000, minZoom: 0.55, maxZoom: 1.12, followLerp: 5, lookAhead: 40, previewLerp: 0.8 };

/** Skill-Sterne entlang der Wege */
export const SKILL_STARS = { max: 24, pickupRadius: 34, minDoorDistance: 90, minSpawnDistance: 60 };
