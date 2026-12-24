import { useEffect, useRef } from 'preact/hooks';
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { gameRecord } from '#domain/progress/progress.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { starText } from '../../components/stars.tsx';
import { GAMES } from '../../games/catalog.ts';
import { Quiz } from './quiz.tsx';
import { useTypewriter } from './use-typewriter.ts';

/** Zeit, um die Auflösung zu lesen, bevor der Fokus zum Spiel-Knopf wandert */
const REVEAL_READING_MS = 900;

function Story({ text }: { text: string }) {
    const { t } = useI18n();
    const { resume } = useResume();
    const { visibleText, finished, finish } = useTypewriter(text);
    return (
        <div class="story">
            <img class="story-photo" src={resume.profileImage} alt="" />
            <div class="story-bubble" onClick={finish}>
                <span class="story-name">{t('station.tells', { name: resume.firstName })}</span>
                <p class={`type ${finished ? 'doneT' : ''}`}>{visibleText}</p>
            </div>
        </div>
    );
}

interface StoryStepProps {
    chapter: ExplorableChapterId;
    onPlay: () => void;
    onSkip: () => void;
}

export function StoryStep({ chapter, onPlay, onSkip }: StoryStepProps) {
    const {
        services: { device, sound }
    } = useApp();
    const { t } = useI18n();
    const progress = useProgress();
    const { story, ask } = useResume().resume.stations[chapter];
    const playButton = useRef<HTMLButtonElement>(null);
    const focusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const answered = Boolean(progress.answers[chapter]);
    const { icon, seconds } = GAMES[chapter];
    const record = gameRecord(progress, chapter);

    useEffect(() => {
        if (answered || !ask) playButton.current?.focus({ preventScroll: true });
        return () => clearTimeout(focusTimer.current);
    }, []);

    const offerGame = () => {
        playButton.current?.scrollIntoView({ block: 'nearest', behavior: device.prefersReducedMotion ? 'auto' : 'smooth' });
        focusTimer.current = setTimeout(() => playButton.current?.focus({ preventScroll: true }), REVEAL_READING_MS);
    };
    const withClick = (action: () => void) => () => {
        sound.play('click');
        action();
    };

    return (
        <>
            <Story text={story} />
            {ask && <Quiz chapter={chapter} ask={ask} onAnswered={offerGame} />}
            <div class="game-card">
                <div class="gc-icon">{icon}</div>
                <div class="gc-txt">
                    <span class="kicker">
                        {t('station.minigame')} · {seconds ? t('station.seconds', { n: seconds }) : t('games.noLimit')}
                    </span>
                    <strong>{t(`games.${chapter}.name`)}</strong>
                    {record.best > 0 && (
                        <span class="gc-best">
                            {t('games.best', { n: record.best })} · {starText(record.stars)}
                        </span>
                    )}
                </div>
                <button type="button" ref={playButton} class={`btn primary ${answered ? 'pulse' : ''}`} onClick={withClick(onPlay)}>
                    ▶ {t('games.play')}
                </button>
            </div>
            <div class="skipline">
                <button type="button" class="linkbtn" onClick={withClick(onSkip)}>
                    {t('station.skipToFacts')}
                </button>
            </div>
        </>
    );
}
