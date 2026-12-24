// Lässt ein Spiel auf einer Leinwand laufen: Größe, Eingaben und Bildtakt.
import type { Point } from '#domain/math.ts';
import { FrameScheduler } from '../../canvas/frame-scheduler.ts';
import { createLayer, get2d, type Context } from '../../canvas/shapes.ts';
import { Field, FIELD_WIDTH } from './field.ts';
import type { GameContent, GameDefinition, MiniGame } from './game.ts';
import { drawHud } from './hud.ts';
import { drawNightSky, shadeBackground } from './night.ts';
import { Round, type RoundEnvironment } from './round.ts';

const MAX_PIXEL_RATIO = 1.5;
/** Höchstens so viele Pixel breit rechnet ein Spiel, egal wie groß der Bildschirm ist. */
const MAX_BACKING_PX = 1200;
const MIN_STAGE_HEIGHT = 200;
const IDLE_PAUSE_MS = 1000 / 30;
/** Diese Tasten scrollen sonst die Seite. */
const SCROLL_KEYS = [' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export interface RunnerOptions {
    definition: GameDefinition;
    duration: number | null;
    content: GameContent;
    environment: RoundEnvironment;
    onFinish: (round: Round, game: MiniGame) => void;
}

export class GameRunner {
    private readonly canvas: HTMLCanvasElement;
    private readonly stage: HTMLElement;
    private readonly c: Context;
    private readonly options: RunnerOptions;
    private readonly scheduler = new FrameScheduler((_now, dt) => this.frame(dt));
    private readonly resizeObserver = new ResizeObserver(() => this.onResize());
    private readonly listeners = new AbortController();
    private round: Round;
    private game: MiniGame;
    private background: HTMLCanvasElement | null = null;
    /** Gerätepixel je Feldeinheit */
    private scale = 1;
    private hasReportedFinish = false;

    /** stage: Fläche, die das Spiel füllen darf */
    constructor(canvas: HTMLCanvasElement, stage: HTMLElement, options: RunnerOptions) {
        this.canvas = canvas;
        this.stage = stage;
        this.c = get2d(canvas);
        this.options = options;
        this.round = this.createRound();
        this.game = this.createGame();
        this.fit();
        this.listen();
        this.resizeObserver.observe(stage);
        this.scheduler.wake();
    }

    destroy(): void {
        this.scheduler.stop();
        this.resizeObserver.disconnect();
        this.listeners.abort();
    }

    start(): void {
        if (this.round.phase === 'countdown' || this.round.isPlaying) return;
        this.round = this.createRound();
        this.game = this.createGame();
        this.hasReportedFinish = false;
        this.fit();
        this.round.begin();
        this.scheduler.wake();
    }

    finish(): void {
        this.round.finish();
    }

    // ---- Größe
    private get available(): { width: number; height: number } {
        return { width: this.stage.clientWidth || FIELD_WIDTH, height: Math.max(MIN_STAGE_HEIGHT, this.stage.clientHeight) };
    }

    private createRound(): Round {
        const { width, height } = this.available;
        return new Round(new Field(height / width), this.options.duration, this.options.environment);
    }

    private createGame(): MiniGame {
        const { definition, content } = this.options;
        const game = definition.create(this.round, content);
        this.round.board.starScores = game.starScores;
        return game;
    }

    /** Größtes Feld im richtigen Seitenverhältnis, das auf die Bühne passt */
    private fit(): void {
        const {
            canvas,
            round: { field }
        } = this;
        const { width, height } = this.available;
        const cssWidth = Math.floor(Math.min(width, (height * field.width) / field.height));
        const cssHeight = Math.round((cssWidth * field.height) / field.width);
        const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1, MAX_BACKING_PX / cssWidth);
        canvas.width = Math.round(cssWidth * pixelRatio);
        canvas.height = Math.round(cssHeight * pixelRatio);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;
        this.scale = canvas.width / field.width;
        this.background = this.paintBackground();
    }

    private paintBackground(): HTMLCanvasElement | null {
        const { definition } = this.options;
        const { field, isNight } = this.round;
        if (!definition.paintBackground) return null;
        const { canvas, context: c } = createLayer(this.canvas.width, this.canvas.height);
        c.scale(this.scale, this.scale);
        definition.paintBackground(c, field);
        if (isNight) {
            shadeBackground(c, field);
            if (definition.moon) drawNightSky(c, field, definition.moon(field));
        }
        return canvas;
    }

    /** Vor dem Start darf sich das Seitenverhältnis noch ändern, während einer Partie nur die Größe. */
    private onResize(): void {
        if (this.round.phase === 'ready') {
            const round = this.createRound();
            if (round.field.height !== this.round.field.height) {
                this.round = round;
                this.game = this.createGame();
            }
        }
        this.fit();
        this.scheduler.wake();
    }

    // ---- Eingaben
    private listen(): void {
        const { signal } = this.listeners;
        const { canvas } = this;
        canvas.addEventListener(
            'pointerdown',
            (event) => {
                event.preventDefault();
                canvas.setPointerCapture(event.pointerId);
                this.round.pointer.isDown = true;
                this.round.movePointer(this.toField(event));
                if (this.round.isPlaying) this.game.press?.(this.round.pointer);
            },
            { signal }
        );
        canvas.addEventListener(
            'pointermove',
            (event) => {
                this.round.movePointer(this.toField(event));
                if (this.round.isPlaying) this.game.move?.(this.round.pointer);
            },
            { signal }
        );
        const release = () => {
            if (this.round.pointer.isDown && this.round.isPlaying) this.game.release?.();
            this.round.pointer.isDown = false;
        };
        canvas.addEventListener('pointerup', release, { signal });
        canvas.addEventListener('pointercancel', release, { signal });
        window.addEventListener('keydown', (event) => this.onKey(event, true), { signal });
        window.addEventListener('keyup', (event) => this.onKey(event, false), { signal });
    }

    private onKey(event: KeyboardEvent, isDown: boolean): void {
        const { phase, isPlaying } = this.round;
        if (!isPlaying && phase !== 'countdown') return;
        const isUsed = isPlaying && this.game.key?.(event.key, isDown, event.repeat);
        if (isDown && (isUsed || SCROLL_KEYS.includes(event.key))) event.preventDefault();
    }

    private toField({ clientX, clientY }: PointerEvent): Point {
        const { left, top, width, height } = this.canvas.getBoundingClientRect();
        const { field } = this.round;
        return { x: ((clientX - left) / width) * field.width, y: ((clientY - top) / height) * field.height };
    }

    // ---- Bilder
    private frame(dt: number): number {
        const { round, game } = this;
        const gameDt = round.advance(dt);
        if (gameDt > 0) game.update(gameDt);
        this.render();
        if (round.phase === 'over' && !this.hasReportedFinish) {
            this.hasReportedFinish = true;
            this.options.onFinish(round, game);
        }
        const isLively = round.isPlaying || round.phase === 'countdown' || round.effects.isActive;
        return isLively ? 0 : IDLE_PAUSE_MS;
    }

    private render(): void {
        const { c, round, game, scale } = this;
        const { effects } = round;
        c.setTransform(1, 0, 0, 1, 0, 0);
        if (this.background) c.drawImage(this.background, 0, 0);
        c.setTransform(scale, 0, 0, scale, 0, 0);
        c.save();
        effects.applyShake(c);
        game.draw(c);
        effects.draw(c);
        c.restore();
        effects.drawFlash(c);
        drawHud(c, round, game.status);
    }
}
