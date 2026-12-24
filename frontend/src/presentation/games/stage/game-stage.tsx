// Bühne eines Minispiels: Startkarte → Spiel → Ergebnis. Der Code des Spiels wird geladen, während man die Startkarte liest.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { gameRecord } from '#domain/progress/progress.ts';
import { useApp } from '../../app-context.ts';
import { GAMES, type GameResult } from '../catalog.ts';
import type { GameContent, MiniGame } from '../engine/game.ts';
import type { Round } from '../engine/round.ts';
import { GameRunner } from '../engine/runner.ts';
import { IntroCard } from './intro-card.tsx';
import { ResultCard, type Outcome } from './result-card.tsx';

/** Kurz innehalten, bevor das Ergebnis erscheint */
const RESULT_DELAY_MS = 750;
const START_KEYS = ['Enter', ' '];

interface GameStageProps {
    chapter: ExplorableChapterId;
    onDone: (result: GameResult) => void;
}

/** Lädt das Spiel und lässt es auf der Leinwand laufen. */
function useGameRunner(chapter: ExplorableChapterId, onFinish: (round: Round, game: MiniGame) => void) {
    const { services, flow } = useApp();
    const canvas = useRef<HTMLCanvasElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const runner = useRef<GameRunner | null>(null);
    const isStartRequested = useRef(false);

    useEffect(() => {
        const { device, i18n, resume, sound, theme } = services;
        const { language, t } = i18n.get();
        const { resume: data, profile } = resume.get(language);
        const content: GameContent = {
            visitedCountries: profile.visitedCountries,
            skills: profile.skillNames,
            aiSkills: data.aiSkills.map(({ name }) => name),
            projects: data.projects.map(({ title }) => title),
            traits: data.traits,
            volunteering: data.volunteer.map(({ title }) => title)
        };
        let isCancelled = false;
        void GAMES[chapter].load().then((definition) => {
            if (isCancelled || !canvas.current || !stage.current) return;
            runner.current = new GameRunner(canvas.current, stage.current, {
                definition,
                content,
                onFinish,
                duration: GAMES[chapter].seconds,
                environment: {
                    t,
                    language,
                    hasTouch: device.hasTouch,
                    still: device.prefersReducedMotion,
                    isNight: () => theme.get() === 'dark',
                    playSound: sound.play,
                    vibrate: (milliseconds) => {
                        if (!device.prefersReducedMotion) device.vibrate(milliseconds);
                    }
                }
            });
            flow.registerGame(() => runner.current?.finish());
            if (isStartRequested.current) runner.current.start();
        });
        return () => {
            isCancelled = true;
            runner.current?.destroy();
            flow.registerGame(null);
        };
    }, [chapter]);
    /** Startet die Partie – oder merkt sich den Wunsch, solange das Spiel noch lädt. */
    const startGame = () => {
        isStartRequested.current = true;
        runner.current?.start();
    };
    return { canvas, stage, startGame };
}

export function GameStage({ chapter, onDone }: GameStageProps) {
    const { progress, sound } = useApp().services;
    const [outcome, setOutcome] = useState<Outcome | null>(null);
    const [isRunning, setRunning] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const { canvas, stage, startGame } = useGameRunner(chapter, (round, game) => {
        const { score, stars, hits, missingToNextStar, notableBestCombo: bestCombo } = round.board;
        const previousBest = gameRecord(progress.get(), chapter).best;
        progress.recordGame(chapter, score, stars);
        timer.current = setTimeout(() => {
            setOutcome({ score, stars, missingToNextStar, bestCombo, previousBest, count: game.resultCount ?? hits });
            setRunning(false);
        }, RESULT_DELAY_MS);
    });
    useEffect(() => () => clearTimeout(timer.current), []);

    const start = () => {
        setOutcome(null);
        setRunning(true);
        startGame();
    };
    const leave = () => {
        if (!outcome) return;
        const { score, stars, previousBest } = outcome;
        sound.play('click');
        onDone({ score, stars, isNewBest: score > previousBest });
    };

    // Enter und Leertaste: Startkarte → los, Ergebnis → weiter bzw. nochmal
    useEffect(() => {
        if (isRunning) return;
        const onKeyDown = (event: KeyboardEvent) => {
            const isOnControl = event.target instanceof Element && event.target.closest('button, a, input, textarea') !== null;
            if (isOnControl || !START_KEYS.includes(event.key)) return;
            event.preventDefault();
            if (outcome && event.key === 'Enter') leave();
            else start();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isRunning, outcome]);

    return (
        <div class="mg-stage" ref={stage}>
            <div class="arc" style={{ '--arc': GAMES[chapter].color }}>
                <canvas class="arc-cnv" ref={canvas} />
                {!isRunning && (
                    <div class="arc-ov show">
                        {outcome ? (
                            <ResultCard chapter={chapter} outcome={outcome} onAgain={start} onNext={leave} />
                        ) : (
                            <IntroCard chapter={chapter} onStart={start} />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
