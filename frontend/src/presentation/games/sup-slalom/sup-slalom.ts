// Freizeit & Ehrenamt: „SUP-Slalom“ – das Board folgt Maus oder Finger; Felsen ausweichen, Sterne und Herzen sammeln.
// Jedes Herz steht für ein Ehrenamt aus dem Lebenslauf.
import { clamp, lerp, type Point } from '#domain/math.ts';
import { randomBetween, shuffled } from '#domain/random.ts';
import type { Context } from '../../canvas/shapes.ts';
import { BONUS, GOLD } from '../engine/colors.ts';
import type { Field } from '../engine/field.ts';
import type { GameContent, GameDefinition, MiniGame } from '../engine/game.ts';
import { shadeBackground } from '../engine/night.ts';
import type { Round } from '../engine/round.ts';
import { drawBank, drawBoard, drawFind, drawRiver, type BankItem, type Board, type Find, type FindKind } from './drawing.ts';

const LANE_WIDTH = 125;
const SPEED = { start: 250, gain: 10, max: 460, idle: 110, catchUp: 1.2, crashFactor: 0.6 };
const ROW = { first: 0.6, min: 0.55, max: 0.8, logShare: 0.2, logAfter: 2, rockShare: 0.55, starsInRow: 3, starGap: 46 };
/** Was auf der freien Spur liegt: Zufallszahl unter share und frühestens nach after Sekunden */
const EXTRAS: readonly { kind: FindKind; share: number; after: number }[] = [
    { kind: 'duck', share: 0.06, after: 0 },
    { kind: 'ramp', share: 0.14, after: 3 },
    { kind: 'heart', share: 0.3, after: 1.5 },
    { kind: 'star', share: 0.88, after: 0 }
];
/** Halbe Breite und Höhe zum Prüfen von Berührungen */
const SIZE: Record<FindKind, { halfWidth: number; halfHeight: number }> = {
    rock: { halfWidth: 26, halfHeight: 22 },
    log: { halfWidth: 100, halfHeight: 14 },
    star: { halfWidth: 18, halfHeight: 18 },
    heart: { halfWidth: 20, halfHeight: 18 },
    duck: { halfWidth: 20, halfHeight: 18 },
    ramp: { halfWidth: 40, halfHeight: 20 }
};
const POINTS = { star: 1, heart: 3, duck: 4, ramp: 2, closeCall: 1 };
const BOARD = {
    fromBottom: 96,
    follow: 13,
    halfWidth: 14,
    halfHeight: 26,
    jumpSeconds: 0.85,
    invulnerableSeconds: 1.1,
    wobbleSeconds: 0.6
};
/** So knapp am Hindernis vorbei gibt es einen Bonuspunkt */
const CLOSE_CALL_PX = 34;
const BANK = { items: 18, gap: 60, treeShare: 0.7 };
const LEFT_KEYS = ['ArrowLeft', 'a', 'A'];
const RIGHT_KEYS = ['ArrowRight', 'd', 'D'];

const isObstacle = ({ kind }: Find): boolean => kind === 'rock' || kind === 'log';
const laneCenters = ({ centerX }: Field) => [centerX - LANE_WIDTH, centerX, centerX + LANE_WIDTH] as const;

class SupSlalom implements MiniGame {
    readonly starScores = [7, 18, 32] as const;
    private readonly round: Round;
    private readonly lanes: readonly [number, number, number];
    private readonly causes: string[];
    private readonly board: Board;
    private readonly banks: BankItem[];
    private finds: Find[] = [];
    private lane = 1;
    private speed = SPEED.start;
    private scroll = 0;
    private nextRowIn = ROW.first;
    private nextCause = 0;

    constructor(round: Round, { volunteering }: GameContent) {
        const { field } = round;
        this.round = round;
        this.lanes = laneCenters(field);
        this.causes = shuffled(volunteering);
        this.board = { x: field.centerX, y: field.height - BOARD.fromBottom, lean: 0, invulnerable: 0, jump: 0, wobble: 0, paddle: 0 };
        this.banks = Array.from({ length: BANK.items }, (_, index) => ({
            side: index % 2 ? 1 : -1,
            y: index * BANK.gap,
            size: randomBetween(0.8, 1.3),
            ...this.randomBankItem()
        }));
    }

    press(point: Point): void {
        this.move(point);
    }
    /** Das Board nimmt die nächstliegende Spur. */
    move({ x }: Point): void {
        const gaps = this.lanes.map((center) => Math.abs(x - center));
        this.steerTo(gaps.indexOf(Math.min(...gaps)));
    }
    key(key: string, isDown: boolean, isRepeat: boolean): boolean {
        const step = LEFT_KEYS.includes(key) ? -1 : RIGHT_KEYS.includes(key) ? 1 : 0;
        if (step && isDown && !isRepeat) this.steerTo(this.lane + step);
        return step !== 0;
    }

    update(dt: number): void {
        const { round, board } = this;
        const { field, isPlaying } = round;
        const targetSpeed = Math.min(SPEED.max, SPEED.start + round.elapsed * SPEED.gain) * round.pace * Math.sqrt(field.tallness);
        if (isPlaying) this.speed = lerp(this.speed, targetSpeed, dt * SPEED.catchUp);
        else this.lane = 1 + Math.round(Math.sin(round.clock * 0.8));
        const travelled = (isPlaying ? this.speed : SPEED.idle) * dt;
        this.scroll += travelled;
        this.scrollBanks(travelled);
        const laneX = this.lanes[this.lane] ?? field.centerX;
        board.x = lerp(board.x, laneX, Math.min(1, dt * BOARD.follow));
        board.lean = laneX - board.x;
        board.paddle += dt * (isPlaying ? 5 : 2);
        board.invulnerable = Math.max(0, board.invulnerable - dt);
        board.jump = Math.max(0, board.jump - dt / BOARD.jumpSeconds);
        board.wobble = Math.max(0, board.wobble - dt);
        for (const find of this.finds) find.y += travelled;
        if (isPlaying) {
            this.spawnRows(travelled);
            this.leaveWake();
            for (const find of this.finds) this.checkContact(find);
        }
        this.finds = this.finds.filter((find) => find.y < field.height + 80 && (!find.isDone || isObstacle(find)));
    }

    draw(c: Context): void {
        const { round, lanes } = this;
        const { field, clock } = round;
        drawRiver(c, field, lanes, this.scroll);
        for (const item of this.banks) drawBank(c, field, item);
        if (round.isNight) shadeBackground(c, field);
        for (const find of this.finds) drawFind(c, find, clock);
        drawBoard(c, this.board);
        round.drawHint(c, round.t(round.environment.hasTouch ? 'games.lake.hintTouch' : 'games.lake.hintMouse'), field.centerX, 90);
    }

    private steerTo(lane: number): void {
        const { board, round } = this;
        const next = clamp(lane, 0, this.lanes.length - 1);
        if (next === this.lane) return;
        this.lane = next;
        round.effects.burst(board.x, board.y + 20, 6, ['#e0fbff', '#fff'], 100, { gravity: 0, life: 0.4, size: 4 });
    }

    // ---- Fluss
    private randomBankItem(): Pick<BankItem, 'isTree' | 'offset'> {
        return { isTree: Math.random() < BANK.treeShare, offset: randomBetween(0, 40) };
    }

    private scrollBanks(travelled: number): void {
        for (const item of this.banks) {
            item.y += travelled;
            if (item.y > this.round.field.height + 60) Object.assign(item, { y: item.y - BANK.items * BANK.gap, ...this.randomBankItem() });
        }
    }

    private leaveWake(): void {
        const { board, round } = this;
        if (Math.random() >= 0.7) return;
        const options = { direction: Math.PI / 2, spread: 0.8, gravity: -40, life: 0.5, size: 4 };
        round.effects.burst(board.x + randomBetween(-8, 8), board.y + 40, 1, ['rgba(255,255,255,0.8)'], 40, options);
    }

    private spawnRows(travelled: number): void {
        this.nextRowIn -= travelled / SPEED.start;
        if (this.nextRowIn > 0) return;
        this.nextRowIn = randomBetween(ROW.min, ROW.max);
        const freeLane = Math.floor(Math.random() * this.lanes.length);
        this.spawnObstacles(freeLane);
        this.spawnExtra(this.lanes[freeLane] ?? this.round.field.centerX);
    }

    /** Eine Spur bleibt immer frei. */
    private spawnObstacles(freeLane: number): void {
        const { centerX } = this.round.field;
        const isLog = freeLane !== 1 && this.round.elapsed > ROW.logAfter && Math.random() < ROW.logShare;
        if (isLog) {
            this.add('log', centerX + (freeLane === 0 ? 1 : -1) * (LANE_WIDTH / 2), -40);
            return;
        }
        this.lanes.forEach((x, lane) => {
            if (lane !== freeLane && Math.random() < ROW.rockShare) this.add('rock', x + randomBetween(-10, 10), -randomBetween(40, 70));
        });
    }

    private spawnExtra(x: number): void {
        const chance = Math.random();
        const isAvailable = (kind: FindKind) => kind !== 'heart' || this.causes.length > 0;
        const extra = EXTRAS.find(({ kind, share, after }) => chance < share && this.round.elapsed >= after && isAvailable(kind));
        if (extra?.kind === 'star') for (let i = 0; i < ROW.starsInRow; i++) this.add('star', x, -40 - i * ROW.starGap);
        else if (extra) this.add(extra.kind, x, -50);
    }

    private add(kind: FindKind, x: number, y: number): void {
        this.finds.push({ kind, x, y, ...SIZE[kind], isDone: false, isPassed: false, closestGap: Infinity });
    }

    // ---- Berührungen
    private checkContact(find: Find): void {
        const { board, round } = this;
        if (find.isDone) return;
        const gapX = Math.abs(find.x - board.x) - find.halfWidth - BOARD.halfWidth;
        const gapY = Math.abs(find.y - board.y) - find.halfHeight - BOARD.halfHeight;
        if (gapX < 0 && gapY < 0) {
            if (isObstacle(find)) this.crash(find);
            else this.collect(find);
        } else if (gapY < 0) find.closestGap = Math.min(find.closestGap, gapX);
        else if (isObstacle(find) && !find.isPassed && find.y > board.y) {
            find.isPassed = true;
            const isCloseCall = find.closestGap < CLOSE_CALL_PX && board.jump <= 0 && board.invulnerable <= 0;
            if (isCloseCall) round.addPoints(POINTS.closeCall, board.x, board.y - 60, round.t('games.lake.close'), BONUS);
        }
    }

    private crash(find: Find): void {
        const { board, round } = this;
        if (board.jump > 0 || board.invulnerable > 0) return;
        find.isDone = true;
        board.invulnerable = BOARD.invulnerableSeconds;
        board.wobble = BOARD.wobbleSeconds;
        this.speed *= SPEED.crashFactor;
        round.miss(board.x, board.y - 50, round.t('games.lake.splash'));
        round.effects.burst(board.x, board.y, 26, ['#bdefff', '#fff', '#7dd3fc'], 300, { gravity: 600, size: 6 });
    }

    private collect(find: Find): void {
        const { round, board } = this;
        const { effects, t, field } = round;
        const { x, y, kind } = find;
        if (kind === 'ramp' && board.jump > 0) return;
        find.isDone = true;
        switch (kind) {
            case 'star':
                round.hit(POINTS.star, x, y - 26);
                round.play('coin');
                effects.burst(x, y, 10, [GOLD, '#fff'], 160, { shape: 'star', size: 5, gravity: 0 });
                break;
            case 'heart':
                round.hit(POINTS.heart, field.centerX, y - 40, this.causes[this.nextCause++ % this.causes.length], '#ffb3c7');
                round.play('bonus');
                effects.ring(x, y, '#ff5f8a', 46);
                effects.burst(x, y, 18, ['#ff5f8a', '#ffb3c7', '#fff'], 220, { gravity: 0 });
                break;
            case 'duck':
                round.hit(POINTS.duck, x, y - 30, t('games.lake.duck'), GOLD);
                round.play('bonus');
                effects.ring(x, y, GOLD, 40);
                effects.burst(x, y, 20, [GOLD, '#ffb703', '#fff'], 240, { shape: 'star', size: 6, gravity: 0 });
                break;
            case 'ramp':
                board.jump = 1;
                round.addPoints(POINTS.ramp, x, y - 40, t('games.lake.air'), BONUS);
                round.play('whoosh');
        }
    }
}

export const supSlalom: GameDefinition = { create: (round, content) => new SupSlalom(round, content) };
