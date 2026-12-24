// Vertrag zwischen Engine und Spiel. Die Engine kümmert sich um Zeit, Punkte, Eingaben und Effekte,
// ein Spiel nur um seine Regeln und sein Bild. Alle Spiele verzeihen Fehler: Sie kosten die Combo, nie das Spiel.
import type { Point } from '#domain/math.ts';
import type { Context } from '../../canvas/shapes.ts';
import type { Field } from './field.ts';
import type { Round } from './round.ts';

/** Inhalte des Lebenslaufs, mit denen die Spiele arbeiten */
export interface GameContent {
    visitedCountries: readonly string[];
    skills: readonly string[];
    aiSkills: readonly string[];
    projects: readonly string[];
    traits: readonly string[];
    volunteering: readonly string[];
}

/** Eine laufende Partie. update() läuft auch hinter Startkarte und Countdown, damit sich etwas bewegt. */
export interface MiniGame {
    /** Punkte für einen, zwei und drei Sterne */
    readonly starScores: readonly [number, number, number];
    /** Anzeige oben rechts bei Spielen ohne Zeitlimit */
    readonly status?: string;
    /** Zahl im Ergebnistext; ohne Angabe die Treffer */
    readonly resultCount?: number;
    update: (dt: number) => void;
    draw: (c: Context) => void;
    press?: (point: Point) => void;
    move?: (point: Point) => void;
    release?: () => void;
    /** Liefert true, wenn das Spiel die Taste benutzt. */
    key?: (key: string, isDown: boolean, isRepeat: boolean) => boolean;
}

export interface GameDefinition {
    create: (round: Round, content: GameContent) => MiniGame;
    /** Unbewegter Hintergrund; wird je Größe nur einmal gezeichnet */
    paintBackground?: (c: Context, field: Field) => void;
    /** Hier steht nachts der Mond – tagsüber die Sonne */
    moon?: (field: Field) => Point;
}
