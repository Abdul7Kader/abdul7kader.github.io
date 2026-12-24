// Bildungsweg: „Wort-Ninja“ – durch fliegende Wörter in vier Sprachen wischen, Bomben meiden.
// Die Übersetzung erscheint in der Sprache der Seite.
import { distance, distanceToSegment, type Point } from '#domain/math.ts';
import { pickRandom, randomBetween } from '#domain/random.ts';
import { fillRect, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import { BONUS, GOLD } from '../engine/colors.ts';
import type { GameDefinition, MiniGame } from '../engine/game.ts';
import type { Round } from '../engine/round.ts';
import { drawText, measureText } from '../engine/text.ts';
import { drawBomb, drawWord, ITEM_HEIGHT, WORD_SIZE } from './drawing.ts';
import { BACKGROUND_LETTERS, GOLD_WORD, LANGUAGE_COLORS, WORDS, type WordLanguage } from './words.ts';

const FLIGHT = { gravity: 520, minLaunch: 560, maxLaunch: 640 };
const SPAWN = { first: 0.4, bombShare: 0.17, bombAfter: 1.5, minGap: 0.55, startGap: 1.05, faster: 0.025, tripleAfter: 7 };
const GOLDEN = { share: 0.12, after: 3, points: 4, slowMotion: 0.5 };
const HOME_LANGUAGE_SHARE = 1 / 7;
const WIDTH = { bomb: 52, minWord: 84, wordPadding: 56 };
const HALVES = { gravity: 900, life: 1.2, push: 140 };
const TRAIL_LIFE = 0.16;
/** Nach einer Bombe schneidet die Klinge kurz nicht. */
const STUN_SECONDS = 0.45;
const MULTI_SLICE = { count: 3, points: 3, window: 0.35 };
const LETTERS = 14;
const HIT_PADDING = { swipe: 6, tap: 4 };

export interface Flyer extends Point {
    width: number;
    velocityX: number;
    velocityY: number;
    rotation: number;
    spin: number;
    isGone: boolean;
    /** null = Bombe */
    word: { text: string; translation: string; language: WordLanguage; isGold: boolean } | null;
}
interface Half extends Flyer {
    side: -1 | 1;
    age: number;
}

class WordNinja implements MiniGame {
    readonly starScores = [8, 20, 34] as const;
    private readonly round: Round;
    private readonly homeLanguage: WordLanguage;
    private readonly foreignLanguages: WordLanguage[];
    private readonly letters: { x: number; y: number; letter: string; size: number; speed: number }[];
    private context: Context | null = null;
    private flyers: Flyer[] = [];
    private halves: Half[] = [];
    private trail: (Point & { age: number })[] = [];
    private nextLaunchIn = SPAWN.first;
    private slicesInSwipe = 0;
    private swipeWindow = 0;
    private stunLeft = 0;

    constructor(round: Round) {
        const { field, environment } = round;
        this.round = round;
        this.homeLanguage = environment.language;
        this.foreignLanguages = (Object.keys(LANGUAGE_COLORS) as WordLanguage[]).filter((language) => language !== this.homeLanguage);
        this.letters = Array.from({ length: LETTERS }, () => ({
            x: randomBetween(0, field.width),
            y: randomBetween(0, field.height),
            letter: pickRandom(BACKGROUND_LETTERS),
            size: randomBetween(26, 70),
            speed: randomBetween(4, 12)
        }));
    }

    press(point: Point): void {
        this.trail = [{ ...point, age: 0 }];
        if (this.stunLeft > 0) return;
        const touched = this.flyers.find((flyer) => {
            const reach = Math.max(0, flyer.width / 2 - ITEM_HEIGHT / 2);
            return (
                distanceToSegment(point.x, point.y, flyer.x - reach, flyer.y, flyer.x + reach, flyer.y) < ITEM_HEIGHT / 2 + HIT_PADDING.tap
            );
        });
        if (touched) this.slice(touched, -0.5);
    }
    move(point: Point): void {
        if (!this.round.pointer.isDown) return;
        const last = this.trail.at(-1);
        if (last && distance(point.x, point.y, last.x, last.y) > 3) this.swipe(last, point);
        this.trail.push({ ...point, age: 0 });
    }
    release(): void {
        this.slicesInSwipe = 0;
    }

    update(dt: number): void {
        const { field, phase } = this.round;
        for (const letter of this.letters) {
            letter.y -= letter.speed * dt;
            if (letter.y < -60) Object.assign(letter, { x: randomBetween(0, field.width), y: field.height + 60 });
        }
        if (phase !== 'over') this.launchWords(dt);
        for (const flyer of this.flyers) this.moveFlyer(flyer, dt);
        this.flyers = this.flyers.filter(({ isGone }) => !isGone);
        for (const half of this.halves) {
            half.age += dt;
            half.velocityY += HALVES.gravity * dt;
            half.x += half.velocityX * dt;
            half.y += half.velocityY * dt;
            half.rotation += half.spin * dt;
        }
        this.halves = this.halves.filter(({ age, y }) => age < HALVES.life && y < field.height + 80);
        for (const point of this.trail) point.age += dt;
        this.trail = this.trail.filter(({ age }) => age < TRAIL_LIFE);
        this.swipeWindow -= dt;
        if (this.swipeWindow <= 0) this.slicesInSwipe = 0;
        this.stunLeft = Math.max(0, this.stunLeft - dt);
    }

    draw(c: Context): void {
        const { round } = this;
        this.context = c;
        for (const { letter, x, y, size } of this.letters) drawText(c, letter, x, y, size, 'rgba(255,255,255,0.05)');
        for (const flyer of this.flyers) this.drawFlyer(c, flyer);
        for (const half of this.halves) {
            c.globalAlpha = 1 - half.age / HALVES.life;
            this.drawFlyer(c, half, half.side);
            c.globalAlpha = 1;
        }
        this.drawTrail(c);
        round.drawHint(c, round.t('games.school.hint'), round.field.centerX, round.field.height - 40, { size: 18 });
    }

    // ---- Wörter
    private launchWords(dt: number): void {
        const { elapsed, pace } = this.round;
        this.nextLaunchIn -= dt;
        if (this.nextLaunchIn > 0) return;
        this.nextLaunchIn = Math.max(SPAWN.minGap, SPAWN.startGap - elapsed * SPAWN.faster) / pace;
        const count = 1 + (Math.random() < 0.5 ? 1 : 0) + (elapsed > SPAWN.tripleAfter && Math.random() < 0.45 ? 1 : 0);
        for (let i = 0; i < count; i++) this.launch();
    }

    private launch(): void {
        const { field, elapsed } = this.round;
        const isBomb = elapsed > SPAWN.bombAfter && Math.random() < SPAWN.bombShare;
        const word = isBomb ? null : this.chooseWord();
        const textWidth = word && this.context ? measureText(this.context, word.text, WORD_SIZE) : 0;
        const x = randomBetween(90, field.width - 90);
        this.flyers.push({
            x,
            y: field.height + 30,
            word,
            isGone: false,
            width: word ? Math.max(WIDTH.minWord, textWidth + WIDTH.wordPadding) : WIDTH.bomb,
            velocityX: (field.centerX - x) * randomBetween(0.25, 0.6) + randomBetween(-40, 40),
            velocityY: -randomBetween(FLIGHT.minLaunch, FLIGHT.maxLaunch) * Math.sqrt(field.tallness),
            rotation: randomBetween(-0.2, 0.2),
            spin: randomBetween(-1.2, 1.2)
        });
    }

    private chooseWord(): Flyer['word'] {
        const isGold = this.round.elapsed > GOLDEN.after && Math.random() < GOLDEN.share;
        const word = isGold ? GOLD_WORD : pickRandom(WORDS);
        const language = Math.random() < HOME_LANGUAGE_SHARE ? this.homeLanguage : pickRandom(this.foreignLanguages);
        return { text: word[language], translation: word[this.homeLanguage], language, isGold };
    }

    private moveFlyer(flyer: Flyer, dt: number): void {
        const { round } = this;
        flyer.velocityY += FLIGHT.gravity * dt;
        flyer.x += flyer.velocityX * dt;
        flyer.y += flyer.velocityY * dt;
        flyer.rotation += flyer.spin * dt * 0.3;
        if (flyer.velocityY <= 0 || flyer.y <= round.field.height + 50) return;
        flyer.isGone = true;
        if (flyer.word && round.isPlaying && round.board.combo > 0)
            round.miss(flyer.x, round.field.height - 30, round.t('games.school.missed'), { quiet: true });
    }

    // ---- Schneiden
    private swipe(from: Point, to: Point): void {
        if (this.stunLeft > 0) return;
        const direction = Math.atan2(to.y - from.y, to.x - from.x);
        for (const flyer of this.flyers) {
            const reach = Math.max(0, flyer.width / 2 - ITEM_HEIGHT / 2);
            const gaps = [-reach, 0, reach].map((offset) => distanceToSegment(flyer.x + offset, flyer.y, from.x, from.y, to.x, to.y));
            if (!flyer.isGone && Math.min(...gaps) < ITEM_HEIGHT / 2 + HIT_PADDING.swipe) this.slice(flyer, direction);
        }
    }

    private slice(flyer: Flyer, direction: number): void {
        flyer.isGone = true;
        if (flyer.word) this.sliceWord(flyer, flyer.word, direction);
        else this.explode(flyer);
    }

    private explode({ x, y }: Flyer): void {
        const { round } = this;
        round.miss(x, y - 34, round.t('games.school.boom'));
        round.effects.flash('#fff', 0.7);
        round.effects.shake(18);
        round.effects.burst(x, y, 40, ['#ff8a3d', GOLD, '#333', '#ff5f6d'], 380, { size: 7 });
        round.freeze(90);
        round.play('boom');
        this.stunLeft = STUN_SECONDS;
        this.trail = [];
    }

    private sliceWord(flyer: Flyer, { text, translation, language, isGold }: NonNullable<Flyer['word']>, direction: number): void {
        const { round } = this;
        const { effects } = round;
        const { x, y } = flyer;
        this.splitInHalves(flyer, direction);
        const color = isGold ? GOLD : LANGUAGE_COLORS[language];
        effects.burst(x, y, 18, [color, '#fff', color], 300, { size: 6, gravity: 700 });
        round.hit(
            isGold ? GOLDEN.points : 1,
            x,
            y - 36,
            language === this.homeLanguage ? text : `${text} = ${translation}`,
            isGold ? GOLD : '#fff'
        );
        round.play(isGold ? 'bonus' : 'slice');
        if (isGold) {
            round.slowMotion(GOLDEN.slowMotion);
            effects.ring(x, y, GOLD, 70);
            effects.flash(GOLD, 0.25);
        }
        this.slicesInSwipe++;
        this.swipeWindow = MULTI_SLICE.window;
        if (this.slicesInSwipe !== MULTI_SLICE.count) return;
        round.addPoints(MULTI_SLICE.points, x, y - 70, round.t('games.school.multi'), BONUS);
        round.play('combo');
        round.slowMotion(0.25);
        effects.ring(x, y, BONUS, 60);
    }

    private splitInHalves(flyer: Flyer, direction: number): void {
        const normal = { x: Math.cos(direction + Math.PI / 2), y: Math.sin(direction + Math.PI / 2) };
        for (const side of [-1, 1] as const) {
            this.halves.push({
                ...flyer,
                side,
                age: 0,
                spin: side * randomBetween(3, 6),
                velocityX: flyer.velocityX * 0.5 + normal.x * side * HALVES.push,
                velocityY: Math.min(flyer.velocityY, 0) * 0.3 + normal.y * side * HALVES.push - 80
            });
        }
    }

    // ---- Zeichnen
    /** side: nur die linke (-1) oder rechte (1) Hälfte */
    private drawFlyer(c: Context, { x, y, width, rotation, word }: Flyer, side?: -1 | 1): void {
        const { clock } = this.round;
        c.save();
        c.translate(x, y);
        c.rotate(rotation);
        if (side) {
            c.beginPath();
            c.rect(side < 0 ? -width : 0, -ITEM_HEIGHT * 2, width, ITEM_HEIGHT * 4);
            c.clip();
        }
        if (word) drawWord(c, word, width, clock);
        else drawBomb(c, clock);
        c.restore();
    }

    private drawTrail(c: Context): void {
        c.save();
        c.lineCap = 'round';
        this.trail.slice(1).forEach((point, index) => {
            const before = this.trail[index] ?? point;
            const strength = 1 - point.age / TRAIL_LIFE;
            setStroke(c, this.stunLeft > 0 ? `rgba(255,120,120,${strength})` : `rgba(190,240,255,${strength * 0.6})`, 12 * strength);
            strokeLine(c, [before.x, before.y], [point.x, point.y]);
            setStroke(c, `rgba(255,255,255,${strength})`, 5 * strength);
            strokeLine(c, [before.x, before.y], [point.x, point.y]);
        });
        c.restore();
    }
}

export const wordNinja: GameDefinition = {
    create: (round) => new WordNinja(round),
    paintBackground(c, { width, height }) {
        const night = c.createLinearGradient(0, 0, width, height);
        night.addColorStop(0, '#1d1b3a');
        night.addColorStop(1, '#3b2667');
        fillRect(c, night, 0, 0, width, height);
    }
};
