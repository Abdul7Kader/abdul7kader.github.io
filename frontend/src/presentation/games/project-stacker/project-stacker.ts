// Projekt-Baustelle: „Projekt-Stapler“ – Blöcke mit Projekten, Skills und Eigenschaften genau aufeinandersetzen.
import { lerp } from '#domain/math.ts';
import type { Context } from '../../canvas/shapes.ts';
import { GOLD } from '../engine/colors.ts';
import type { GameContent, GameDefinition, MiniGame } from '../engine/game.ts';
import { drawNightSky, shadeBackground } from '../engine/night.ts';
import type { Round } from '../engine/round.ts';
import { BLOCK_HEIGHT, drawBlock, drawCrane, drawGuides, drawLegend, drawSky, HUES, type Block } from './drawing.ts';
import { chooseLabels, type Label } from './labels.ts';

const BLOCK = { baseWidth: 240, minWidth: 54, maxWidth: 250, growth: 14 };
const SPEED = { start: 170, gain: 9, max: 340 };
/** So genau muss ein Block für „Perfekt!“ sitzen */
const PERFECT_PX = 7;
const PERFECTS_TO_GROW = 3;
const POINTS = { perfect: 2, placed: 1, allDone: 10 };
const STAR_FACTORS = [0.8, 1.25, 1.8] as const;
const FINISH_DELAY = 1.3;
const GROUND = 56;
/** Platz für Kran und Anzeige über dem Turm */
const FREE_ABOVE_TOWER = 184;
const FALL_GRAVITY = 1100;
const DROP_KEYS = [' ', 'Enter', 'ArrowDown'];

interface FallingBlock extends Block {
    y: number;
    velocityX: number;
    velocityY: number;
    rotation: number;
    spin: number;
}

class ProjectStacker implements MiniGame {
    readonly starScores: readonly [number, number, number];
    private readonly round: Round;
    private readonly labels: Label[];
    private readonly tower: Block[];
    /** Oberster Block des Turms */
    private top: Block;
    private current: Block | null = null;
    private direction = 1;
    private speed = SPEED.start;
    /** Um so viel ist die Kamera nach oben gefahren */
    private camera = 0;
    private falling: FallingBlock[] = [];
    private perfectRun = 0;
    private finishIn = 0;

    constructor(round: Round, content: GameContent) {
        const [one, two, three] = STAR_FACTORS;
        this.round = round;
        this.labels = chooseLabels(content);
        const total = this.labels.length;
        this.starScores = [Math.round(total * one), Math.round(total * two), Math.round(total * three)];
        this.top = {
            x: round.field.centerX - BLOCK.baseWidth / 2,
            width: BLOCK.baseWidth,
            label: round.t('games.projects.base'),
            kind: null,
            hue: HUES.base,
            bounce: 0
        };
        this.tower = [this.top];
    }

    get resultCount(): number {
        return this.tower.length - 1;
    }
    get status(): string {
        return `🏗️ ${this.resultCount} / ${this.labels.length}`;
    }

    press(): void {
        this.drop();
    }
    key(key: string, isDown: boolean, isRepeat: boolean): boolean {
        if (!DROP_KEYS.includes(key)) return false;
        if (isDown && !isRepeat) this.drop();
        return true;
    }

    update(dt: number): void {
        const { round, tower } = this;
        const { height } = round.field;
        if (round.isPlaying) {
            if (!this.current) this.hangNextBlock();
            this.swing(dt);
        }
        for (const block of this.falling) {
            block.velocityY += FALL_GRAVITY * dt;
            block.x += block.velocityX * dt;
            block.y += block.velocityY * dt;
            block.rotation += block.spin * dt;
        }
        this.falling = this.falling.filter(({ y }) => y + this.camera < height + 200);
        for (const block of tower) block.bounce = Math.max(0, block.bounce - dt * 4);
        const visibleBlocks = Math.floor((height - GROUND - FREE_ABOVE_TOWER) / BLOCK_HEIGHT);
        this.camera = lerp(this.camera, Math.max(0, (tower.length - visibleBlocks) * BLOCK_HEIGHT), Math.min(1, dt * 4));
        if (this.finishIn > 0) {
            this.finishIn -= dt;
            if (this.finishIn <= 0) round.finish();
        }
    }

    draw(c: Context): void {
        const { round, camera, tower, current } = this;
        const { field, t } = round;
        drawSky(c, field, camera);
        if (round.isNight) {
            shadeBackground(c, field);
            drawNightSky(c, field);
        }
        const kindName = (kind: Label['kind']) => t(`games.projects.kinds.${kind}`);
        const draw = (block: Block, y: number) => drawBlock(c, block, y, field, kindName);
        tower.forEach((block, level) => {
            const y = this.levelY(level) + camera - Math.sin(block.bounce * Math.PI) * 4;
            if (y >= -BLOCK_HEIGHT * 2 && y <= field.height + 20) draw(block, y);
        });
        for (const block of this.falling) {
            const y = block.y + camera;
            const center = { x: block.x + block.width / 2, y: y + BLOCK_HEIGHT / 2 };
            c.save();
            c.translate(center.x, center.y);
            c.rotate(block.rotation);
            c.translate(-center.x, -center.y);
            draw(block, y);
            c.restore();
        }
        if (current) {
            const y = this.levelY(tower.length) + camera;
            drawGuides(c, this.top, y);
            draw(current, y);
            drawCrane(c, current.x + current.width / 2, y);
        }
        drawLegend(c, field, kindName);
        round.drawHint(c, t('games.projects.hint'), field.centerX, 92);
    }

    /** Oberkante eines Stockwerks ohne Kamerafahrt */
    private levelY(level: number): number {
        return this.round.field.height - GROUND - level * BLOCK_HEIGHT;
    }

    private hangNextBlock(): void {
        const level = this.tower.length;
        const label = this.labels[level - 1];
        if (!label) return;
        const { width } = this.top;
        const { field, pace } = this.round;
        this.direction = level % 2 ? 1 : -1;
        this.speed = Math.min(SPEED.max, SPEED.start + level * SPEED.gain) * pace;
        this.current = {
            x: (this.direction > 0 ? 30 : field.width - 30) - width / 2,
            width,
            label: label.text,
            kind: label.kind,
            hue: HUES[label.kind] + (level % 3) * 8,
            bounce: 0
        };
    }

    private swing(dt: number): void {
        const { current } = this;
        if (!current) return;
        const left = 20 - current.width * 0.6;
        const right = this.round.field.width - 20 - current.width * 0.4;
        current.x += this.direction * this.speed * dt;
        if (current.x > right) this.direction = -1;
        if (current.x < left) this.direction = 1;
        current.x = Math.min(right, Math.max(left, current.x));
    }

    // ---- Absetzen
    private drop(): void {
        const { current, top, round } = this;
        if (!current) return;
        const offset = current.x - top.x;
        const y = this.levelY(this.tower.length) + this.camera;
        this.current = null;
        if (Math.abs(offset) >= top.width) {
            this.letFall(current, this.direction * 80, 0, this.direction * 2);
            this.perfectRun = 0;
            round.miss(round.field.centerX, y - 40, round.t('games.projects.missed'));
            return;
        }
        if (Math.abs(offset) <= PERFECT_PX) this.placePerfectly(current, y);
        else this.placeCut(current, offset, y);
        this.settle(current, y);
    }

    private placePerfectly(block: Block, y: number): void {
        const { round } = this;
        block.x = this.top.x;
        this.perfectRun++;
        const grows = this.perfectRun >= PERFECTS_TO_GROW;
        if (grows) {
            const growth = Math.max(0, Math.min(BLOCK.growth, BLOCK.maxWidth - block.width));
            block.width += growth;
            block.x -= growth / 2;
        }
        const centerX = block.x + block.width / 2;
        round.hit(POINTS.perfect, centerX, y - 30, round.t(grows ? 'games.projects.perfectGrow' : 'games.projects.perfect'), GOLD);
        round.effects.ring(centerX, y + BLOCK_HEIGHT / 2, '#fff', block.width / 2);
        round.play('perfect');
    }

    /** Was übersteht, wird abgeschnitten – aber nie so viel, dass der Turm unspielbar schmal wird. */
    private placeCut(block: Block, offset: number, y: number): void {
        const { top, round } = this;
        const side = Math.sign(offset);
        const cutWidth = Math.abs(offset);
        this.letFall({ ...block, x: side > 0 ? top.x + top.width : block.x, width: cutWidth, label: '' }, side * 90, -60, side * 3);
        const left = Math.max(block.x, top.x);
        const overlap = top.width - cutWidth;
        block.width = Math.max(BLOCK.minWidth, overlap);
        block.x = left + overlap / 2 - block.width / 2;
        this.perfectRun = 0;
        round.board.combo = 0;
        round.addPoints(POINTS.placed, block.x + block.width / 2, y - 26);
        round.play('thud');
    }

    private letFall(block: Block, velocityX: number, velocityY: number, spin: number): void {
        this.falling.push({ ...block, y: this.levelY(this.tower.length), velocityX, velocityY, rotation: 0, spin });
    }

    private settle(block: Block, y: number): void {
        const { round, tower } = this;
        block.bounce = 1;
        tower.push(block);
        this.top = block;
        round.effects.shake(3);
        round.effects.burst(block.x + block.width / 2, y + BLOCK_HEIGHT, 10, ['#fff', '#e5e7eb'], 140, {
            gravity: 200,
            life: 0.4,
            size: 4
        });
        if (this.resultCount < this.labels.length) return;
        round.addPoints(POINTS.allDone, round.field.centerX, round.field.centerY - 40, round.t('games.projects.allDone'), GOLD);
        round.play('fanfare');
        round.effects.flash('#fff', 0.4);
        this.finishIn = FINISH_DELAY;
    }
}

export const projectStacker: GameDefinition = { create: (round, content) => new ProjectStacker(round, content) };
