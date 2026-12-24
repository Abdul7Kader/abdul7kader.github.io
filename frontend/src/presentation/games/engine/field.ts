// Spielfeld in logischen Einheiten: immer 600 breit und 420 hoch. Auf dem Handy hochkant wächst es bis 780,
// damit es den Bildschirm füllt.
import { clamp } from '#domain/math.ts';

export const FIELD_WIDTH = 600;
const BASE_HEIGHT = 420;
const MAX_HEIGHT = 780;
/** Anteil, mit dem Beschriftungen im hohen Feld mitwachsen */
const LABEL_GROWTH = 0.45;

export class Field {
    readonly width = FIELD_WIDTH;
    readonly height: number;

    constructor(aspect: number) {
        this.height = Math.round(clamp(FIELD_WIDTH * aspect, BASE_HEIGHT, MAX_HEIGHT));
    }

    get centerX(): number {
        return this.width / 2;
    }
    get centerY(): number {
        return this.height / 2;
    }
    /** Zusätzliche Höhe gegenüber dem normalen Feld */
    get extraHeight(): number {
        return this.height - BASE_HEIGHT;
    }
    /** Wie viel höher als normal das Feld ist (1 bis 1,86); Spiele passen damit Tempo und Abstände an. */
    get tallness(): number {
        return this.height / BASE_HEIGHT;
    }
    /** Vergrößerung für Anzeigen und beschriftete Dinge, damit Schrift auf dem Handy lesbar bleibt */
    get labelScale(): number {
        return 1 + (this.tallness - 1) * LABEL_GROWTH;
    }
}
