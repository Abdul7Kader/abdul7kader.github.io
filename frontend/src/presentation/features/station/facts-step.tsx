import type { ComponentType } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { nextChapter } from '#domain/progress/progress.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';
import { starText } from '../../components/stars.tsx';
import { useInitialFocus } from '../../components/use-initial-focus.ts';
import type { GameResult } from '../../games/catalog.ts';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { ArrivalFacts } from './facts/arrival-facts.tsx';
import { CareerFacts } from './facts/career-facts.tsx';
import { LabFacts } from './facts/lab-facts.tsx';
import { LakeFacts } from './facts/lake-facts.tsx';
import { ProjectFacts } from './facts/project-facts.tsx';
import { SchoolFacts } from './facts/school-facts.tsx';

export interface FactsProps {
    /** Hat der Besucher im Minispiel gerade Sterne geholt? */ rewarded: boolean;
}

const FACTS: Record<ExplorableChapterId, ComponentType<FactsProps>> = {
    arrival: ArrivalFacts,
    school: SchoolFacts,
    career: CareerFacts,
    lab: LabFacts,
    projects: ProjectFacts,
    lake: LakeFacts
};

function Achievement({ chapter, isNew, result }: { chapter: ExplorableChapterId; isNew: boolean; result?: GameResult }) {
    const { t } = useI18n();
    const { badge } = useResume().resume.stations[chapter];
    return (
        <div class={`achv ${isNew ? 'new' : ''}`}>
            <span class="b-icon">
                <Icon name={CHAPTER_APPEARANCE[chapter].icon} />
            </span>
            <div>
                <small>
                    {isNew ? t('station.unlocked') : t('station.result')}
                    {result && <span class="a-stars">{starText(result.stars)}</span>}
                </small>
                <strong>{badge}</strong>
                {result && (
                    <p>
                        {t('station.points', { n: result.score })}
                        {result.isNewBest && ` · ${t('station.newBest')}`}
                    </p>
                )}
            </div>
        </div>
    );
}

interface FactsStepProps {
    chapter: ExplorableChapterId;
    result?: GameResult;
    onReplay: () => void;
}

export function FactsStep({ chapter, result, onReplay }: FactsStepProps) {
    const {
        flow,
        services: { progress: progressService, sound }
    } = useApp();
    const { t } = useI18n();
    const progress = useProgress();
    const { stations } = useResume().resume;
    const [isNew] = useState(() => !progressService.get().visited.has(chapter));
    const nextButton = useInitialFocus<HTMLButtonElement>();
    // Vor dem Zeichnen, damit das Kapitel auch zählt, wenn jemand das Fenster sofort schließt.
    useLayoutEffect(() => flow.discover(chapter), []);

    const { value } = stations[chapter];
    const next = nextChapter(progress);
    const nextStation = next && next !== chapter ? stations[next] : null;
    const Facts = FACTS[chapter];
    const replay = () => {
        sound.play('click');
        onReplay();
    };
    const proceed = () => {
        sound.play('click');
        flow.closeStation(next);
    };

    return (
        <>
            {(isNew || result) && <Achievement chapter={chapter} isNew={isNew} result={result} />}
            {value && (
                <p class="benefit">
                    <small>{progress.company ? t('station.benefitFirm', { firm: progress.company }) : t('station.benefit')}</small>
                    {value}
                </p>
            )}
            <div class="info">
                <Facts rewarded={Boolean(result?.stars)} />
            </div>
            {nextStation?.teaser && (
                <p class="teaser">
                    <span>{t('station.upNext')}</span> {nextStation.teaser}
                </p>
            )}
            <footer class="panel-foot">
                <button type="button" class="btn ghost small" onClick={replay}>
                    <Icon name="play" /> {result ? t('station.playAgain') : t('station.playGame')}
                </button>
                <span class="spacer" />
                <button type="button" ref={nextButton} class="btn primary" onClick={proceed}>
                    {nextStation ? t('station.next', { title: nextStation.title }) : t('station.backToWorld')}
                </button>
            </footer>
        </>
    );
}
