// Ein Kapitel: Erzähltext mit Rätselfrage → Minispiel (freiwillig) → Fakten mit Nutzen fürs Team und Ausblick.
// Warum in dieser Reihenfolge: Wer erst rät, will die Antwort wissen und merkt sie sich besser (docs/PSYCHOLOGIE.md).
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { EXPLORABLE_CHAPTERS, FINALE, type ChapterId } from '#shared/contracts/chapters.ts';
import { CHAPTER_COUNT, isExplorable } from '#domain/progress/progress.ts';
import type { DialogParams } from '#application/dialogs.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { CloseButton, Dialog } from '../../components/dialog.tsx';
import { lazyComponent } from '../../components/lazy-component.tsx';
import type { GameResult } from '../../games/catalog.ts';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { FactsStep } from './facts-step.tsx';
import { StoryStep } from './story-step.tsx';

const Finale = lazyComponent(async () => (await import('../finale/finale.tsx')).Finale);
const GameStep = lazyComponent(async () => (await import('./game-step.tsx')).GameStep);

const TITLE_ID = 'station-title';
type Step = { name: 'story' } | { name: 'game' } | { name: 'facts'; result?: GameResult };

function StationHead({ chapter }: { chapter: ChapterId }) {
    const { flow } = useApp();
    const { t } = useI18n();
    const { visited } = useProgress();
    const station = useResume().resume.stations[chapter];
    return (
        <header class="sp-hero">
            <CloseButton onClick={() => flow.closeStation()} />
            <div class="sp-meta">
                <span>
                    {isExplorable(chapter)
                        ? t('station.chapter', { n: EXPLORABLE_CHAPTERS.indexOf(chapter) + 1, total: CHAPTER_COUNT })
                        : t('station.finale')}
                </span>
                <span>{station.era}</span>
            </div>
            <div class="sp-title">
                <span class="sp-emoji">{CHAPTER_APPEARANCE[chapter].emoji}</span>
                <h2 id={TITLE_ID}>{station.title}</h2>
            </div>
            <div class="sp-steps">
                {EXPLORABLE_CHAPTERS.map((id) => {
                    if (id === chapter) return <i key={id} class="cur" />;
                    return <i key={id} class={visited.has(id) ? 'done' : ''} />;
                })}
            </div>
        </header>
    );
}

export function StationDialog({ chapter, showFacts }: DialogParams['station']) {
    const {
        flow,
        services: { progress }
    } = useApp();
    const [step, setStep] = useState<Step>(() => ({ name: showFacts || progress.get().visited.has(chapter) ? 'facts' : 'story' }));
    const panel = useRef<HTMLDivElement>(null);
    const playing = step.name === 'game';
    const showGame = useCallback(() => setStep({ name: 'game' }), []);
    const showResult = useCallback((result?: GameResult) => setStep({ name: 'facts', result }), []);
    useEffect(() => {
        if (panel.current) panel.current.scrollTop = 0;
    }, [step]);

    const [c1, c2] = CHAPTER_APPEARANCE[chapter].colors;
    // Beim Spielen schließt ein Klick daneben nichts: Ein Wisch über den Rand soll kein Spiel abbrechen.
    return (
        <Dialog id="station" labelledBy={TITLE_ID} onBackdropClick={playing ? undefined : () => flow.closeStation()}>
            <div class={`panel station-panel ${playing ? 'playing' : ''}`} ref={panel} style={{ '--c1': c1, '--c2': c2 }}>
                <StationHead chapter={chapter} />
                <div id="station-body">
                    {chapter === FINALE && <Finale />}
                    {isExplorable(chapter) && step.name === 'story' && (
                        <StoryStep chapter={chapter} onPlay={showGame} onSkip={() => showResult()} />
                    )}
                    {isExplorable(chapter) && step.name === 'game' && <GameStep chapter={chapter} onDone={showResult} />}
                    {isExplorable(chapter) && step.name === 'facts' && (
                        <FactsStep chapter={chapter} result={step.result} onReplay={showGame} />
                    )}
                </div>
            </div>
        </Dialog>
    );
}
