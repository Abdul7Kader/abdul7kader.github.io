// Eine Partie: Phasen und Zeit, Punkte und Effekte. Spiele melden hier Treffer und Fehler.
import type { SoundEffect } from '#application/ports.ts';
import type { Translator } from '#application/i18n/translator.ts';
import type { Language } from '#shared/languages.ts';
import type { Point } from '#domain/math.ts';
import { drawText } from './text.ts';
import type { Context } from '../../canvas/shapes.ts';
import { GOLD, WARNING } from './colors.ts';
import { Effects } from './effects.ts';
import type { Field } from './field.ts';
import { Scoreboard } from './scoreboard.ts';

export type Phase = 'ready' | 'countdown' | 'playing' | 'over';

export const COUNTDOWN = { from: 3, stepSeconds: 0.5 };
export const GO_SECONDS = 0.7;
/** Endspurt: In den letzten Sekunden zählt alles doppelt – der Schluss bleibt am besten in Erinnerung. */
const RUSH = { seconds: 4, factor: 2, size: 30, y: 128 };
export const LAST_SECONDS = 3;
const SLOW_MOTION = 0.35;
const COMBO_Y = 96;
const STAR_SPARKS = { x: 68, y: 46, count: 16, speed: 220 };
const VIBRATION_MS = { miss: 35, star: 18 };
const STAR_SOUNDS: readonly SoundEffect[] = ['star0', 'star1', 'star2'];
const CONFETTI = ['#ffd166', '#ff8a3d', '#2ec4b6', '#fff', '#ff5f6d'];
const HINT_SECONDS = 2.4;

interface HintStyle {
    size?: number;
    color?: string;
    align?: CanvasTextAlign;
    outline?: number;
}

/** Was eine Partie von außen braucht */
export interface RoundEnvironment {
    t: Translator;
    language: Language;
    hasTouch: boolean;
    still: boolean;
    isNight: () => boolean;
    playSound: (effect: SoundEffect) => void;
    vibrate: (milliseconds: number) => void;
}

export class Round {
    phase: Phase = 'ready';
    /** Läuft immer weiter; treibt Animationen */
    clock = 0;
    /** Sekunden seit „Los!“ */
    elapsed = 0;
    countdown = 0;
    /** Restzeit der „Los!“-Einblendung */
    goLeft = 0;
    isRush = false;
    readonly pointer = { x: 0, y: 0, isDown: false };
    readonly field: Field;
    readonly effects: Effects;
    readonly board = new Scoreboard();
    readonly environment: RoundEnvironment;
    /** Spieldauer in Sekunden, null = ohne Zeitlimit */
    readonly duration: number | null;
    /** Kurzes Aufpumpen der Anzeigen nach einem Ereignis, 1 → 0 */
    readonly bumps = { score: 0, combo: 0, star: 0 };
    private freezeLeft = 0;
    private slowLeft = 0;
    private lastAnnounced = 0;

    constructor(field: Field, duration: number | null, environment: RoundEnvironment) {
        this.field = field;
        this.duration = duration;
        this.environment = environment;
        this.effects = new Effects(field, environment.still);
        this.pointer.x = field.centerX;
        this.pointer.y = field.centerY;
    }

    get t(): Translator {
        return this.environment.t;
    }
    get isPlaying(): boolean {
        return this.phase === 'playing';
    }
    get isNight(): boolean {
        return this.environment.isNight();
    }
    get pace(): number {
        return this.board.pace;
    }
    get secondsLeft(): number {
        return Math.max(0, (this.duration ?? Infinity) - this.elapsed);
    }

    play(effect: SoundEffect): void {
        this.environment.playSound(effect);
    }

    // ---- Meldungen der Spiele
    /** Treffer: zählt mit Combo-Multiplikator */
    hit(points: number, x: number, y: number, label?: string, color?: string): void {
        const { board } = this;
        const before = board.multiplier;
        board.countHit();
        this.addPoints(points * board.multiplier, x, y, label, color);
        if (board.multiplier === before) return;
        this.effects.text(this.field.centerX, COMBO_Y, this.t('games.combo', { m: board.multiplier }), GOLD, 30);
        this.bumps.combo = 1;
        this.play('combo');
    }

    /** Bonus ohne Einfluss auf die Combo */
    addPoints(points: number, x: number, y: number, label?: string, color = '#ffe08a'): void {
        const { board, effects } = this;
        const earnedBefore = board.stars;
        const counted = this.isRush ? points * RUSH.factor : points;
        board.score += counted;
        this.bumps.score = 1;
        for (let star = earnedBefore; star < board.stars; star++) this.celebrateStar(star);
        effects.text(x, y, `${label ? `${label}  ` : ''}+${counted}`, color);
    }

    /** Fehler: kostet nur die Combo. quiet = etwas verpasst, ohne Erschütterung */
    miss(x: number, y: number, label = '', { quiet = false } = {}): void {
        const { board, effects, field } = this;
        if (board.hasNotableCombo) effects.text(field.centerX, COMBO_Y, this.t('games.comboLost'), '#ff9b9b', 20);
        board.countMiss();
        if (!quiet) {
            effects.shake(10);
            this.play('bad');
            this.environment.vibrate(VIBRATION_MS.miss);
        }
        if (label) effects.text(x, y, label, WARNING, 20);
    }

    freeze(milliseconds: number): void {
        this.freezeLeft = Math.max(this.freezeLeft, milliseconds / 1000);
    }

    slowMotion(seconds: number): void {
        if (!this.environment.still) this.slowLeft = Math.max(this.slowLeft, seconds);
    }

    /** Kurze Anleitung, die in den ersten Sekunden verblasst */
    drawHint(
        c: Context,
        text: string,
        x: number,
        y: number,
        { size = 17, color = '#fff', align = 'center', outline = 5 }: HintStyle = {}
    ): void {
        if (!this.isPlaying || this.elapsed >= HINT_SECONDS) return;
        c.globalAlpha = 1 - this.elapsed / HINT_SECONDS;
        drawText(c, text, x, y, size, color, { align, outline });
        c.globalAlpha = 1;
    }

    // ---- Ablauf
    begin(): void {
        this.phase = 'countdown';
        this.play('click');
    }

    finish(): void {
        if (!this.isPlaying) return;
        this.phase = 'over';
        this.isRush = false;
        const isGreat = this.board.stars >= 2;
        this.play(isGreat ? 'fanfare' : 'good');
        if (isGreat)
            this.effects.burst(this.field.centerX, this.field.centerY, 70, CONFETTI, 420, { shape: 'confetti', life: 1.4, gravity: 380 });
    }

    /** Schreitet voran und liefert die Zeit, die für das Spiel vergangen ist (0 = angehalten, weniger = Zeitlupe). */
    advance(realDt: number): number {
        this.clock += realDt;
        if (this.freezeLeft > 0) {
            this.freezeLeft -= realDt;
            return 0;
        }
        const dt = this.slowLeft > 0 ? realDt * SLOW_MOTION : realDt;
        this.slowLeft = Math.max(0, this.slowLeft - realDt);
        if (this.phase === 'countdown') this.advanceCountdown(dt);
        else if (this.isPlaying) this.advanceClock(dt);
        this.goLeft = Math.max(0, this.goLeft - dt);
        this.bumps.score = Math.max(0, this.bumps.score - dt * 5);
        this.bumps.combo = Math.max(0, this.bumps.combo - dt * 3);
        this.bumps.star = Math.max(0, this.bumps.star - dt * 2);
        this.effects.update(dt);
        return dt;
    }

    private advanceCountdown(dt: number): void {
        this.countdown += dt;
        const number = COUNTDOWN.from - Math.floor(this.countdown / COUNTDOWN.stepSeconds);
        if (number > 0) {
            this.announce(number, 'count');
            return;
        }
        this.phase = 'playing';
        this.goLeft = GO_SECONDS;
        this.lastAnnounced = 0;
        this.play('go');
    }

    private advanceClock(dt: number): void {
        this.elapsed += dt;
        const left = this.secondsLeft;
        if (left <= LAST_SECONDS && left > 0) this.announce(Math.ceil(left), 'tick');
        if (!this.isRush && left <= RUSH.seconds) {
            this.isRush = true;
            this.effects.text(this.field.centerX, RUSH.y * this.field.labelScale, this.t('games.rush'), GOLD, RUSH.size);
            this.play('combo');
        }
        if (left <= 0) this.finish();
    }

    private announce(number: number, sound: SoundEffect): void {
        if (number === this.lastAnnounced) return;
        this.lastAnnounced = number;
        this.play(sound);
    }

    private celebrateStar(star: number): void {
        this.play(STAR_SOUNDS[star] ?? 'star2');
        this.bumps.star = 1;
        this.environment.vibrate(VIBRATION_MS.star);
        const { x, y, count, speed } = STAR_SPARKS;
        this.effects.burst(x, y, count, [GOLD, '#fff'], speed, { shape: 'star', size: 5, gravity: 120 });
    }

    /** Lage des Zeigers im Feld */
    movePointer({ x, y }: Point): void {
        this.pointer.x = x;
        this.pointer.y = y;
    }
}
