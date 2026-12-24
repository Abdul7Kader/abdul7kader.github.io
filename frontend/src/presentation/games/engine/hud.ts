// Anzeigen über dem Spielfeld: Punkte mit Sternbalken, Multiplikator, Zeit, Countdown und Endspurt-Rahmen.
import { easeOut, TAU } from '#domain/math.ts';
import { ellipse, fillRect, fillRoundedRect, fillStar, roundedRect, setStroke, type Context } from '../../canvas/shapes.ts';
import { GOLD } from './colors.ts';
import { COUNTDOWN, GO_SECONDS, LAST_SECONDS, type Round } from './round.ts';
import { drawText, measureText } from './text.ts';

const PANEL = 'rgba(10,18,36,0.55)';
const EDGE = 12;
const SCORE = { width: 126, height: 56, x: 75, y: 31 };
const STARS = { gap: 34, y: 53, radius: 8 };
const TIMER = { width: 100, height: 40, radius: 11, normal: '#2ec4b6', low: '#ff5f6d' };
const COUNTDOWN_SECONDS = COUNTDOWN.from * COUNTDOWN.stepSeconds;

/** Zeichnet um (x, y) herum skaliert */
function drawScaled(c: Context, x: number, y: number, scale: number, draw: () => void): void {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    draw();
    c.restore();
}

/** Drei Sterne, die sich mit den Punkten füllen – der nächste ist immer in Sichtweite. */
function drawStars(c: Context, { board, bumps }: Round): void {
    board.starScores.forEach((_, index) => {
        const x = SCORE.x + (index - (board.starScores.length - 1) / 2) * STARS.gap;
        const radius = STARS.radius + (index === board.stars - 1 ? bumps.star * 5 : 0);
        fillStar(c, 'rgba(255,255,255,0.22)', x, STARS.y, radius, radius * 0.45);
        const fill = board.starFill(index);
        if (fill <= 0) return;
        c.save();
        c.beginPath();
        c.rect(x - radius, STARS.y - radius, radius * 2 * fill, radius * 2);
        c.clip();
        fillStar(c, GOLD, x, STARS.y, radius, radius * 0.45);
        c.restore();
    });
}

function drawScore(c: Context, round: Round): void {
    const { board, bumps, clock } = round;
    fillRoundedRect(c, PANEL, EDGE, EDGE, SCORE.width, SCORE.height, 18);
    drawScaled(c, SCORE.x, SCORE.y, 1 + bumps.score * 0.3, () => drawText(c, String(board.score), 0, 0, 22, '#fff'));
    drawStars(c, round);
    if (board.multiplier === 1) return;
    drawScaled(c, 168, 32, 1 + bumps.combo * 0.5 + Math.sin(clock * 10) * 0.04, () => {
        fillRoundedRect(c, board.multiplier === 2 ? '#ff8a3d' : '#ff3d6e', -22, -15, 44, 30, 15);
        drawText(c, `×${board.multiplier}`, 0, 1, 17, '#fff');
    });
}

/** Rechte obere Ecke; der Ursprung liegt am rechten Rand des Feldes. */
function drawTimer(c: Context, round: Round, duration: number): void {
    const { secondsLeft, isRush, clock, t } = round;
    const isLow = secondsLeft <= LAST_SECONDS;
    const y = 32;
    fillRoundedRect(c, PANEL, -EDGE - TIMER.width, EDGE, TIMER.width, TIMER.height, 20);
    setStroke(c, 'rgba(255,255,255,0.18)', 4);
    ellipse(c, -88, y, TIMER.radius, TIMER.radius);
    c.stroke();
    setStroke(c, isLow ? TIMER.low : isRush ? GOLD : TIMER.normal, 4);
    c.beginPath();
    c.arc(-88, y, TIMER.radius, -TAU / 4, -TAU / 4 + (TAU * secondsLeft) / duration);
    c.stroke();
    const pulse = isLow ? 1 + Math.max(0, Math.sin(clock * 12)) * 0.15 : 1;
    drawScaled(c, -48, y + 1, pulse, () =>
        drawText(c, t('games.secondsShort', { n: Math.ceil(secondsLeft) }), 0, 0, 20, isLow ? '#ff9aa2' : '#fff')
    );
}

function drawStatus(c: Context, status: string): void {
    const width = measureText(c, status, 17) + 30;
    fillRoundedRect(c, PANEL, -EDGE - width, EDGE, width, TIMER.height, 20);
    drawText(c, status, -EDGE - width / 2, 33, 17, '#fff');
}

function drawCountdown(c: Context, { field, countdown }: Round): void {
    const number = COUNTDOWN.from - Math.floor(countdown / COUNTDOWN.stepSeconds);
    const progress = (countdown % COUNTDOWN.stepSeconds) / COUNTDOWN.stepSeconds;
    fillRect(c, `rgba(10,18,36,${0.35 * (1 - countdown / COUNTDOWN_SECONDS) + 0.1})`, 0, 0, field.width, field.height);
    c.globalAlpha = 1 - Math.max(0, progress - 0.7) / 0.3;
    drawScaled(c, field.centerX, field.centerY, 1.7 - easeOut(progress) * 0.7, () =>
        drawText(c, String(number), 0, 0, 96, '#fff', { outline: 10 })
    );
    c.globalAlpha = 1;
}

function drawGo(c: Context, { field, goLeft, t }: Round): void {
    const progress = 1 - goLeft / GO_SECONDS;
    c.globalAlpha = Math.min(1, goLeft / 0.25);
    drawScaled(c, field.centerX, field.centerY, 0.6 + easeOut(progress * 2) * 0.7, () =>
        drawText(c, t('games.go'), 0, 0, 84, GOLD, { outline: 10 })
    );
    c.globalAlpha = 1;
}

function drawRushFrame(c: Context, { field, clock }: Round): void {
    setStroke(c, `rgba(255,209,102,${0.55 + Math.sin(clock * 9) * 0.3})`, 8);
    roundedRect(c, 4, 4, field.width - 8, field.height - 8, 26);
    c.stroke();
}

/** status: Anzeige für Spiele ohne Zeitlimit */
export function drawHud(c: Context, round: Round, status: string | undefined): void {
    const { phase, field, duration, isRush, goLeft } = round;
    if (isRush) drawRushFrame(c, round);
    if (phase === 'playing' || phase === 'countdown') {
        drawScaled(c, 0, 0, field.labelScale, () => drawScore(c, round));
        drawScaled(c, field.width, 0, field.labelScale, () => {
            if (duration !== null) drawTimer(c, round, duration);
            else if (status) drawStatus(c, status);
        });
    }
    if (phase === 'countdown') drawCountdown(c, round);
    if (goLeft > 0) drawGo(c, round);
}
