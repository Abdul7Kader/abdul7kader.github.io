// Business-Viertel: „Prompt-Fabrik“ – ein sicherer KI-Workflow in fünf Schritten. Die Schritte fahren übers Fließband;
// angetippt wird immer der, dessen Platz gerade leuchtet. Störkarten kosten die Combo.
import { clamp, easeOut, lerp, TAU, type Point } from '#domain/math.ts';
import { pickRandom } from '#domain/random.ts';
import { fillRect, fillRoundedRect, setStroke, strokeLine, type Context } from '../../canvas/shapes.ts';
import { GOLD } from '../engine/colors.ts';
import type { GameDefinition, MiniGame } from '../engine/game.ts';
import type { Round } from '../engine/round.ts';
import { CARD, drawBelt, drawCard, drawReport, drawRobot, drawWorkflow, slotX, type Mood } from './drawing.ts';
import { STEPS, TRAPS, type Card } from './steps.ts';

/** Im hohen Feld rutscht das Band nach unten, und die Karten werden größer. */
const LAYOUT = { workflowY: 162, workflowShift: 0.3, beltY: 312, beltShift: 0.62, cardGrowth: 0.35, robotX: 92 };
const SPAWN = { first: 0.2, neededShare: 0.42, trapShare: 0.16, minGap: 0.5, startGap: 0.82, faster: 0.015 };
const BELT = { start: 150, gain: 7, idle: 40 };
const SHIPPING = { delay: 0.26, bonus: 5, happySeconds: 1.2 };
/** Nach so vielen Sekunden ohne Treffer leuchtet die passende Karte. */
const HELP_AFTER = 2.2;
const REPORT_LIFE = 1.2;
const FLIGHT_SPEED = 3.2;
const TAP_PADDING = { x: 6, y: 12 };
const DEMO_CARDS = 5;

interface BeltCard extends Point {
    card: Card;
    shake: number;
    phase: number;
    isGone: boolean;
}
interface FlyingCard {
    card: Card;
    from: Point;
    to: Point;
    progress: number;
}

class PromptFactory implements MiniGame {
    readonly starScores = [10, 24, 40] as const;
    private readonly round: Round;
    private readonly workflowY: number;
    private readonly beltY: number;
    private readonly cardScale: number;
    private cards: BeltCard[] = [];
    private flying: FlyingCard[] = [];
    /** Alter der fertigen Ergebnisse, die der Roboter ausgibt */
    private reports: number[] = [];
    private filled = 0;
    private shipped = 0;
    private shippingIn = 0;
    private happyLeft = 0;
    private nextSpawnIn = SPAWN.first;
    private beltOffset = 0;
    private idleFor = 0;
    private selected: BeltCard | null = null;

    constructor(round: Round) {
        const { extraHeight, tallness } = round.field;
        this.round = round;
        this.workflowY = LAYOUT.workflowY + extraHeight * LAYOUT.workflowShift;
        this.beltY = LAYOUT.beltY + extraHeight * LAYOUT.beltShift;
        this.cardScale = 1 + (tallness - 1) * LAYOUT.cardGrowth;
        this.cards = Array.from({ length: DEMO_CARDS }, (_, index) =>
            this.createCard(index % 2 ? pickRandom(TRAPS) : (STEPS[index] ?? pickRandom(STEPS)), 70 + index * 120)
        );
    }

    get resultCount(): number {
        return this.shipped;
    }

    press(point: Point): void {
        const reachX = (CARD.width * this.cardScale) / 2 + TAP_PADDING.x;
        const reachY = (CARD.height * this.cardScale) / 2 + TAP_PADDING.y;
        const tapped = this.cards.findLast(({ x, y }) => Math.abs(point.x - x) < reachX && Math.abs(point.y - y) < reachY);
        if (tapped) this.take(tapped);
    }

    /** ← → wählt eine Karte, die Leertaste nimmt sie. */
    key(key: string, isDown: boolean, isRepeat: boolean): boolean {
        if (![' ', 'ArrowLeft', 'ArrowRight'].includes(key)) return false;
        if (!isDown || isRepeat) return true;
        if (key === ' ') {
            if (this.selected) this.take(this.selected);
            this.selected = null;
        } else this.moveSelection(key === 'ArrowRight' ? 1 : -1);
        return true;
    }

    update(dt: number): void {
        const { round } = this;
        const speed = round.isPlaying ? (BELT.start + round.elapsed * BELT.gain) * round.pace : BELT.idle;
        this.beltOffset += speed * dt;
        for (const item of this.cards) {
            item.x -= speed * dt;
            item.shake = Math.max(0, item.shake - dt);
        }
        if (round.isPlaying) {
            this.idleFor += dt;
            this.spawnCards(dt, speed);
            this.ship(dt);
        } else if (round.phase !== 'over') this.loopDemoCards();
        this.cards = this.cards.filter(({ isGone, x }) => !isGone && x > -CARD.width * this.cardScale);
        if (this.selected && !this.cards.includes(this.selected)) this.selected = null;
        for (const card of this.flying) card.progress += dt * FLIGHT_SPEED;
        this.flying = this.flying.filter(({ progress }) => progress < 1);
        this.reports = this.reports.map((age) => age + dt).filter((age) => age < REPORT_LIFE);
        this.happyLeft = Math.max(0, this.happyLeft - dt);
    }

    draw(c: Context): void {
        const { round, workflowY, beltY, cardScale } = this;
        const { clock, field, t, isNight } = round;
        const robot = { x: LAYOUT.robotX, y: workflowY };
        drawRobot(c, robot, this.mood, clock, t('games.career.agent'), isNight ? '#e7ebf7' : '#5b5f80', this.happyLeft);
        for (const age of this.reports) drawReport(c, robot, age, REPORT_LIFE);
        drawWorkflow(c, workflowY, this.filled, round.isPlaying, clock, t);
        drawBelt(c, field.width, beltY, cardScale, this.beltOffset);
        for (const card of this.cards) this.drawBeltCard(c, card);
        for (const { card, from, to, progress } of this.flying) {
            const share = easeOut(progress);
            const arc = Math.sin(share * Math.PI) * 60;
            drawCard(c, card, lerp(from.x, to.x, share), lerp(from.y, to.y, share) - arc, 1 - share * 0.2, t, 1 - share * 0.6);
        }
        round.drawHint(c, t('games.career.hint'), field.centerX, beltY + 52 * cardScale + 34, {
            size: 16,
            color: isNight ? '#e7ebf7' : '#4b3fb0',
            outline: 0
        });
    }

    private get mood(): Mood {
        if (this.happyLeft > 0) return 'happy';
        return this.shippingIn > 0 ? 'thinking' : 'calm';
    }

    private drawBeltCard(c: Context, item: BeltCard): void {
        const { round, cardScale } = this;
        const { clock } = round;
        const x = item.x + (item.shake > 0 ? Math.sin(item.shake * 60) * 5 : 0);
        const y = item.y + Math.sin(clock * 4 + item.phase) * 1.5;
        const isHelp = round.isPlaying && this.idleFor > HELP_AFTER && item.card === STEPS[this.filled];
        if (item === this.selected || isHelp) {
            const width = CARD.width * cardScale + 12;
            const height = CARD.height * cardScale + 12;
            const color = item === this.selected ? GOLD : `rgba(255,209,102,${0.45 + Math.sin(clock * 9) * 0.3})`;
            fillRoundedRect(c, color, x - width / 2, y - height / 2, width, height, 20);
        }
        drawCard(c, item.card, x, y, cardScale, round.t);
    }

    // ---- Fließband
    private createCard(card: Card, x: number): BeltCard {
        return { card, x, y: this.beltY, shake: 0, phase: Math.random() * TAU, isGone: false };
    }

    private spawnCards(dt: number, speed: number): void {
        const { elapsed, pace, field } = this.round;
        this.nextSpawnIn -= dt;
        if (this.nextSpawnIn > 0) return;
        const widthGap = (CARD.width * this.cardScale + CARD.gap) / speed; // Karten überlappen nie
        this.nextSpawnIn = Math.max(SPAWN.minGap / pace, (SPAWN.startGap - elapsed * SPAWN.faster) / pace, widthGap);
        this.cards.push(this.createCard(this.chooseCard(), field.width + (CARD.width * this.cardScale) / 2 + 4));
    }

    private chooseCard(): Card {
        const needed = STEPS[this.filled % STEPS.length] ?? pickRandom(STEPS);
        const chance = Math.random();
        if (chance < SPAWN.neededShare) {
            const hasEnough = this.cards.slice(-2).filter(({ card }) => card === needed).length === 2;
            return hasEnough ? pickRandom(STEPS.filter((step) => step !== needed)) : needed;
        }
        return pickRandom(chance < SPAWN.neededShare + SPAWN.trapShare ? TRAPS : STEPS);
    }

    private loopDemoCards(): void {
        for (const card of this.cards) if (card.x < -CARD.width / 2 + 5) card.x += this.round.field.width + CARD.width;
    }

    private moveSelection(step: 1 | -1): void {
        const visible = this.cards.filter(({ x }) => x > 0 && x < this.round.field.width).toSorted((a, b) => a.x - b.x);
        const current = this.selected ? visible.indexOf(this.selected) : -1;
        const next = current < 0 ? (step > 0 ? 0 : visible.length - 1) : clamp(current + step, 0, visible.length - 1);
        this.selected = visible[next] ?? null;
    }

    // ---- Ablauf
    private take(item: BeltCard): void {
        const { round } = this;
        const needed = STEPS[this.filled];
        if (!needed) return;
        const { card, x, y } = item;
        const labelY = y - 46;
        if (card !== needed) {
            item.shake = 0.4;
            round.miss(
                x,
                labelY,
                card.warning ? round.t(card.warning) : round.t('games.career.firstNeed', { step: round.t(needed.label) })
            );
            return;
        }
        item.isGone = true;
        this.idleFor = 0;
        this.flying.push({ card, from: { x, y }, to: { x: slotX(this.filled), y: this.workflowY }, progress: 0 });
        round.hit(1, x, labelY, round.t(card.label), '#fff');
        round.play('pop');
        this.filled++;
        if (this.filled < STEPS.length) return;
        this.shipped++;
        this.shippingIn = SHIPPING.delay;
    }

    /** Alle fünf Schritte erledigt: kurz danach wird ausgeliefert, und der Ablauf beginnt von vorn. */
    private ship(dt: number): void {
        if (this.shippingIn <= 0) return;
        this.shippingIn -= dt;
        if (this.shippingIn > 0) return;
        const { round, workflowY } = this;
        round.addPoints(SHIPPING.bonus, round.field.centerX, workflowY + 82, round.t('games.career.shipped'), GOLD);
        round.play('bonus');
        round.effects.flash('#e9e3ff', 0.35);
        round.effects.burst(LAYOUT.robotX, workflowY, 26, [GOLD, '#b9a8ff', '#fff', '#7ee8fa'], 300, {
            shape: 'star',
            size: 6,
            gravity: 120
        });
        this.happyLeft = SHIPPING.happySeconds;
        this.reports.push(0);
        this.filled = 0;
    }
}

export const promptFactory: GameDefinition = {
    create: (round) => new PromptFactory(round),
    paintBackground(c, { width, height }) {
        const background = c.createLinearGradient(0, 0, 0, height);
        background.addColorStop(0, '#f1edff');
        background.addColorStop(1, '#e2f3ff');
        fillRect(c, background, 0, 0, width, height);
        setStroke(c, 'rgba(123,92,255,0.07)', 1);
        for (let x = 0; x < width; x += 30) strokeLine(c, [x, 0], [x, height]);
        for (let y = 0; y < height; y += 30) strokeLine(c, [0, y], [width, y]);
    }
};
