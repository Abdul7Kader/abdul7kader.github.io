import type { ChapterId } from '#shared/contracts/chapters.ts';
import type { Context } from '../../canvas/shapes.ts';
import type { WorldPalette } from '../config/palette.ts';
import type { Box } from '../geometry.ts';
import type { SignContent } from '../sprites/buildings/building.ts';
import type { Station } from '../state.ts';

/** Etwas Zeichenbares. Was weiter vorn steht (größere depth), verdeckt, was dahinter liegt. */
export interface SceneItem {
    depth: number;
    box: Box;
    draw: (c: Context) => void;
}

/** Was der Renderer außer dem Weltzustand wissen muss: Spielstand, Sprache, Gerät */
export interface SceneInfo extends SignContent {
    /** Ändert sich, sobald Beschriftungen neu gezeichnet werden müssen */
    signVersion: string;
    palette: WorldPalette;
    nextStation: Station | null;
    nearbyStation: Station | null;
    isVisited: (chapter: ChapterId) => boolean;
    isLocked: (chapter: ChapterId) => boolean;
    hasTouch: boolean;
    /** Keine Bewegung gewünscht (Systemeinstellung) */
    still: boolean;
}
