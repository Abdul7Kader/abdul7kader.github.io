// Tech-Lab: „Skill-Regen“ – mit dem Korb echte Technologien aus dem Lebenslauf fangen, Bugs ausweichen.
import { clamp, lerp, TAU, type Point } from '#domain/math.ts';
import { randomBetween, shuffled } from '#domain/random.ts';
import { fillEllipse, fillRect, fillRoundedRect, type Context } from '../../canvas/shapes.ts';
import { BONUS, GOLD } from '../engine/colors.ts';
import type { GameContent, GameDefinition, MiniGame } from '../engine/game.ts';
import type { Round } from '../engine/round.ts';
import { measureText } from '../engine/text.ts';
import { drawBasket, drawBug, drawPill, PILL, type Basket } from './drawing.ts';

const SPAWN = { first: 0.4, bugShare: 0.22, bugAfter: 1.2, goldShare: 0.12, goldAfter: 2.5, minGap: 0.36, startGap: 0.68, faster: 0.02 };
const FALL = { min: 145, max: 185, gain: 9 };
const BASKET = { width: 104, fromBottom: 58, follow: 16, keyStep: 60, catchAbove: 24, catchBelow: 12, visibleItems: 5, edge: 8 };
const POINTS = { skill: 1, gold: 5, closeCall: 1 };
const CLOSE_CALL_PX = 30;
const BUG_WIDTH = 44;
const COLORS = ['#3a86ff', '#0e9f9a', '#7b5cff', '#e08600', '#e0457b', '#16a34a'];
const SUN = { x: 90, y: 100 };
const LEFT_KEYS = ['ArrowLeft', 'a', 'A'];
const RIGHT_KEYS = ['ArrowRight', 'd', 'D'];

export interface FallingItem extends Point {
    /** null = Bug */
    skill: { label: string; color: string; isGold: boolean } | null;
    width: number;
    speed: number;
    rotation: number;
    phase: number;
    isGone: boolean;
}

class SkillRain implements MiniGame {
    readonly starScores = [8, 20, 34] as const;
    private readonly round: Round;
    private readonly skills: string[];
    private readonly goldSkills: string[];
    private readonly basket: Basket;
    private readonly caught = new Set<string>();
    private readonly pressed = { left: false, right: false };
    private context: Context | null = null;
    private targetX: number;
    private items: FallingItem[] = [];
    private nextSpawnIn = SPAWN.first;
    private nextSkill = 0;
    private nextGold = 0;

    constructor(round: Round, { skills, aiSkills }: GameContent) {
        const { field } = round;
        this.round = round;
        this.skills = shuffled(skills);
        this.goldSkills = shuffled(aiSkills);
        this.targetX = field.centerX;
        this.basket = {
            x: field.centerX,
            y: field.height - BASKET.fromBottom,
            width: BASKET.width,
            wobble: 0,
            squash: 0,
            lean: 0,
            contents: []
        };
    }

    /** Verschiedene Technologien, nicht Treffer */
    get resultCount(): number {
        return this.caught.size;
    }

    press(point: Point): void {
        this.move(point);
    }
    move({ x }: Point): void {
        this.targetX = x;
    }
    key(key: string, isDown: boolean): boolean {
        if (LEFT_KEYS.includes(key)) this.pressed.left = isDown;
        else if (RIGHT_KEYS.includes(key)) this.pressed.right = isDown;
        else return false;
        return true;
    }

    update(dt: number): void {
        const { isPlaying, clock, field } = this.round;
        if (isPlaying) {
            const steering = Number(this.pressed.right) - Number(this.pressed.left);
            if (steering) this.targetX = this.basket.x + steering * BASKET.keyStep;
            this.spawnItems(dt);
        } else this.targetX = field.centerX + Math.sin(clock * 1.3) * 140;
        this.moveBasket(dt);
        for (const item of this.items) {
            item.y += item.speed * dt;
            item.phase += dt * 3;
            if (isPlaying) this.checkCatch(item);
        }
        this.items = this.items.filter(({ isGone, y }) => !isGone && y < field.height + 40);
    }

    draw(c: Context): void {
        const { round } = this;
        const { labelScale, centerX } = round.field;
        this.context = c;
        for (const item of this.items) {
            c.save();
            c.translate(item.x + Math.sin(item.phase) * 4, item.y);
            c.scale(labelScale, labelScale);
            if (item.skill) drawPill(c, item.skill, item.width / labelScale, item.rotation + Math.sin(item.phase) * 0.04, round.clock);
            else drawBug(c, item.phase);
            c.restore();
        }
        drawBasket(c, this.basket);
        round.drawHint(c, round.t('games.lab.hint'), centerX, 100);
    }

    private spawnItems(dt: number): void {
        const { elapsed, pace } = this.round;
        this.nextSpawnIn -= dt;
        if (this.nextSpawnIn > 0) return;
        this.nextSpawnIn = Math.max(SPAWN.minGap, SPAWN.startGap - elapsed * SPAWN.faster) / pace;
        this.spawn();
    }

    private spawn(): void {
        const { elapsed, pace, field } = this.round;
        const isBug = elapsed > SPAWN.bugAfter && Math.random() < SPAWN.bugShare;
        const skill = isBug ? null : this.chooseSkill();
        const textWidth = skill && this.context ? measureText(this.context, skill.label, PILL.fontSize) + PILL.padding : BUG_WIDTH;
        const width = textWidth * field.labelScale;
        const margin = width / 2 + 14;
        this.items.push({
            skill,
            width,
            x: randomBetween(margin, field.width - margin),
            y: -30,
            isGone: false,
            speed: (randomBetween(FALL.min, FALL.max) + elapsed * FALL.gain) * Math.sqrt(field.tallness) * pace,
            rotation: randomBetween(-0.12, 0.12),
            phase: Math.random() * TAU
        });
    }

    private chooseSkill(): NonNullable<FallingItem['skill']> {
        const isGold = this.goldSkills.length > 0 && this.round.elapsed > SPAWN.goldAfter && Math.random() < SPAWN.goldShare;
        const label = isGold ? this.goldSkills[this.nextGold++ % this.goldSkills.length] : this.skills[this.nextSkill % this.skills.length];
        const color = isGold ? '#f59e0b' : COLORS[this.nextSkill++ % COLORS.length];
        return { label: label ?? '★', color: color ?? GOLD, isGold };
    }

    private moveBasket(dt: number): void {
        const {
            basket,
            round: { field }
        } = this;
        const before = basket.x;
        const reach = basket.width / 2 + BASKET.edge;
        this.targetX = clamp(this.targetX, reach, field.width - reach);
        basket.x = lerp(basket.x, this.targetX, Math.min(1, dt * BASKET.follow));
        basket.lean = clamp((basket.x - before) * 0.02, -0.25, 0.25);
        basket.wobble = Math.max(0, basket.wobble - dt);
        basket.squash = Math.max(0, basket.squash - dt * 5);
    }

    private checkCatch(item: FallingItem): void {
        const { basket, round } = this;
        const { x, y, skill } = item;
        const gap = Math.abs(x - basket.x) - basket.width / 2 - (skill ? Math.min(26, item.width * 0.25) : 4);
        const isAtBasket = y > basket.y - BASKET.catchAbove && y < basket.y + BASKET.catchBelow;
        if (isAtBasket && gap < 0) {
            item.isGone = true;
            if (skill) this.catchSkill(item, skill);
            else this.catchBug(item);
        } else if (y > round.field.height + 20) {
            item.isGone = true;
            if (skill) {
                if (round.board.combo > 0) round.miss(x, y, '', { quiet: true });
            } else if (gap < CLOSE_CALL_PX) round.addPoints(POINTS.closeCall, basket.x, basket.y - 50, round.t('games.lab.close'), BONUS);
        }
    }

    private catchBug({ x, y }: FallingItem): void {
        const { basket, round } = this;
        basket.wobble = 0.5;
        basket.contents.pop();
        round.miss(basket.x, basket.y - 50, round.t('games.lab.bug'));
        round.effects.burst(x, y, 18, ['#e63950', '#3b1020', '#ffb3bd'], 220, { size: 4, gravity: 600 });
    }

    private catchSkill({ x, y }: FallingItem, { label, color, isGold }: NonNullable<FallingItem['skill']>): void {
        const { basket, round } = this;
        basket.squash = 1;
        basket.contents.push(color);
        if (basket.contents.length > BASKET.visibleItems) basket.contents.shift();
        this.caught.add(label);
        round.hit(isGold ? POINTS.gold : POINTS.skill, x, y - 34, label, isGold ? GOLD : '#fff');
        round.play(isGold ? 'bonus' : 'coin');
        if (isGold) round.effects.ring(x, y, GOLD, 54);
        round.effects.burst(x, y, isGold ? 26 : 10, [color, '#fff', GOLD], 200, { shape: 'star', size: 5, gravity: 150 });
    }
}

export const skillRain: GameDefinition = {
    create: (round, content) => new SkillRain(round, content),
    moon: () => SUN,
    paintBackground(c, { width, height }) {
        const sky = c.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#7cc8ff');
        sky.addColorStop(1, '#e6f7ff');
        fillRect(c, sky, 0, 0, width, height);
        fillEllipse(c, 'rgba(255,236,170,0.45)', SUN.x, SUN.y, 50, 50);
        fillEllipse(c, '#ffe28a', SUN.x, SUN.y, 30, 30);
        for (let i = 0; i < 13; i++) {
            const tower = 50 + ((i * 47) % 80);
            fillRoundedRect(c, 'rgba(80,120,160,0.16)', i * 50 - 14, height - 60 - tower, 40, tower + 40, 5);
        }
        fillEllipse(c, '#a7dc8b', 140, height + 30, 260, 90);
        fillEllipse(c, '#a7dc8b', 480, height + 40, 280, 100);
        fillRect(c, '#7cc46b', 0, height - 26, width, 26);
    }
};
