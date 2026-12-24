import { useEffect, useState } from 'preact/hooks';
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { easeOut } from '#domain/math.ts';
import { MAX_STARS_PER_GAME } from '#domain/progress/progress.ts';
import type { SoundEffect } from '#application/ports.ts';
import { useApp, useI18n } from '../../app-context.ts';

const COUNT_UP_MS = 900;
const STAR_DELAY_MS = { first: 150, step: 220 };
const STAR_SOUNDS: readonly SoundEffect[] = ['star0', 'star1', 'star2'];

export interface Outcome {
    score: number;
    stars: number;
    /** Zahl im Ergebnistext, etwa gefangene Technologien */
    count: number;
    previousBest: number;
    missingToNextStar: number;
    /** 0 = nicht der Rede wert */
    bestCombo: number;
}

/** Zählt die Punkte in kurzer Zeit hoch. */
function useCountUp(target: number): number {
    const { device } = useApp().services;
    const [shown, setShown] = useState(device.prefersReducedMotion ? target : 0);
    useEffect(() => {
        if (device.prefersReducedMotion) return;
        const start = performance.now();
        let request = 0;
        const step = (now: number) => {
            const progress = Math.min(1, (now - start) / COUNT_UP_MS);
            setShown(Math.round(target * easeOut(progress)));
            if (progress < 1) request = requestAnimationFrame(step);
        };
        request = requestAnimationFrame(step);
        return () => cancelAnimationFrame(request);
    }, [target]);
    return shown;
}

interface ResultCardProps {
    chapter: ExplorableChapterId;
    outcome: Outcome;
    onAgain: () => void;
    onNext: () => void;
}

export function ResultCard({ chapter, outcome, onAgain, onNext }: ResultCardProps) {
    const { sound } = useApp().services;
    const { t } = useI18n();
    const { score, stars, count, previousBest, missingToNextStar, bestCombo } = outcome;
    const isRecord = previousBest > 0 && score > previousBest;
    const shownScore = useCountUp(score);
    const praise = t.list('games.praise')[stars];

    useEffect(() => {
        const timers = STAR_SOUNDS.slice(0, stars).map((effect, index) =>
            setTimeout(() => sound.play(effect), STAR_DELAY_MS.first + index * STAR_DELAY_MS.step)
        );
        return () => timers.forEach(clearTimeout);
    }, []);

    const comparison = () => {
        if (isRecord) return `🏆 ${t('games.newRecord')}`;
        if (missingToNextStar) return t('games.toNextStar', { n: missingToNextStar });
        return previousBest > score ? t('games.bestShort', { n: previousBest }) : '';
    };

    const notes = [comparison(), bestCombo ? t('games.bestCombo', { n: bestCombo }) : ''].filter(Boolean).join(' · ');

    return (
        <div class="arc-card result">
            <div class="arc-stars">
                {Array.from({ length: MAX_STARS_PER_GAME }, (_, index) => (
                    <i
                        key={index}
                        class={index < stars ? 'on' : ''}
                        style={{ '--d': `${(STAR_DELAY_MS.first + index * STAR_DELAY_MS.step) / 1000}s` }}
                    >
                        ★
                    </i>
                ))}
            </div>
            <h3>{praise}</h3>
            <div class="arc-score">
                <b>{shownScore}</b>
                <span>{t('games.points')}</span>
            </div>
            <div class={`arc-best ${isRecord ? 'new' : ''}`}>{notes}</div>
            <p class="arc-msg">{t(`games.${chapter}.result`, { n: count })}</p>
            <div class="arc-btns">
                <button type="button" class="arc-again" onClick={onAgain}>
                    ↻ {t('games.again')}
                </button>
                <button type="button" class="arc-next" onClick={onNext}>
                    {t('games.toFacts')}
                </button>
            </div>
        </div>
    );
}
