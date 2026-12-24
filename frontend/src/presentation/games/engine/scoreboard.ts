// Punkte einer Partie: Combo, Multiplikator, Sterne und ein Tempo, das sich dem Können anpasst.
import { clamp } from '#domain/math.ts';

const HITS_PER_MULTIPLIER = 5;
const MAX_MULTIPLIER = 3;
/** Treffer beschleunigen das Spiel, Fehler bremsen es: So bleibt es weder langweilig noch zu schwer. */
const PACE = { min: 0.78, max: 1.28, perHit: 0.014, perMiss: 0.09 };

export class Scoreboard {
    score = 0;
    hits = 0;
    combo = 0;
    bestCombo = 0;
    pace = 1;
    /** Punkte je Stern */
    starScores: readonly number[] = [];

    get multiplier(): number {
        return Math.min(MAX_MULTIPLIER, 1 + Math.floor(this.combo / HITS_PER_MULTIPLIER));
    }
    /** Ist die Combo so lang, dass ihr Verlust eine Meldung wert ist? */
    get hasNotableCombo(): boolean {
        return this.combo >= HITS_PER_MULTIPLIER;
    }
    /** Längste Combo der Partie; 0, wenn sie nicht der Rede wert war */
    get notableBestCombo(): number {
        return this.bestCombo >= HITS_PER_MULTIPLIER ? this.bestCombo : 0;
    }
    get stars(): number {
        return this.starScores.filter((needed) => this.score >= needed).length;
    }
    get missingToNextStar(): number {
        const next = this.starScores[this.stars];
        return next === undefined ? 0 : next - this.score;
    }

    /** Füllstand des Sterns 0 bis 1 */
    starFill(index: number): number {
        const from = this.starScores[index - 1] ?? 0;
        const to = this.starScores[index] ?? Infinity;
        return clamp((this.score - from) / (to - from), 0, 1);
    }

    countHit(): void {
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.hits++;
        this.pace = Math.min(PACE.max, this.pace + PACE.perHit);
    }

    countMiss(): void {
        this.combo = 0;
        this.pace = Math.max(PACE.min, this.pace - PACE.perMiss);
    }
}
