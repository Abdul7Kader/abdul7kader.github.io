// Kapitelübersicht: alle Stationen mit Stand und Sternen; ein Klick läuft hin.
import { CHAPTERS, type ChapterId } from '#shared/contracts/chapters.ts';
import {
    CHAPTER_COUNT,
    discoveredCount,
    gameRecord,
    isExplorable,
    isLocked,
    MAX_STARS,
    MAX_STARS_PER_GAME,
    nextChapter,
    totalStars
} from '#domain/progress/progress.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { CloseButton, Dialog, DialogHead } from '../../components/dialog.tsx';
import { Icon } from '../../components/icon.tsx';
import { GAMES } from '../../games/catalog.ts';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';

function ChapterStatus({ chapter, isNext }: { chapter: ChapterId; isNext: boolean }) {
    const { t } = useI18n();
    const progress = useProgress();
    if (isLocked(progress, chapter))
        return (
            <span class="js">
                🔒 {t('journey.locked')}
                <small>{t('journey.opensAfter', { n: CHAPTER_COUNT })}</small>
            </span>
        );
    if (progress.visited.has(chapter)) {
        const stars = isExplorable(chapter) ? gameRecord(progress, chapter).stars : null;
        return (
            <span class="js done">
                ✓ {t('journey.done')}
                {stars !== null && (
                    <span class="st">
                        {'★'.repeat(stars)}
                        <span class="off">{'★'.repeat(MAX_STARS_PER_GAME - stars)}</span>
                    </span>
                )}
            </span>
        );
    }
    if (isNext)
        return (
            <span class="js next">
                <span class="pill">{t('journey.next')}</span>
            </span>
        );
    return (
        <span class="js">
            {t('journey.open')}
            {isExplorable(chapter) && (
                <small>
                    {GAMES[chapter].icon} {t(`games.${chapter}.name`)}
                </small>
            )}
        </span>
    );
}

function ChapterEntry({ chapter, isNext }: { chapter: ChapterId; isNext: boolean }) {
    const {
        flow,
        services: { sound }
    } = useApp();
    const visited = useProgress().visited.has(chapter);
    const station = useResume().resume.stations[chapter];
    const {
        colors: [color],
        icon
    } = CHAPTER_APPEARANCE[chapter];
    const badge = 'badge' in station ? station.badge : undefined;
    const hint = visited ? [station.era, badge].filter(Boolean).join(' · ') : (station.teaser ?? station.era);
    return (
        <li class={isNext ? 'is-next' : ''}>
            <button
                type="button"
                onClick={() => {
                    sound.play('click');
                    flow.walkTo(chapter);
                }}
            >
                <span class="je" style={{ '--bc': color }}>
                    <Icon name={icon} />
                </span>
                <span class="jt">
                    <strong>{station.title}</strong>
                    <small>{hint}</small>
                </span>
                <ChapterStatus chapter={chapter} isNext={isNext} />
            </button>
        </li>
    );
}

export function JourneyDialog() {
    const { flow } = useApp();
    const { t } = useI18n();
    const progress = useProgress();
    const next = nextChapter(progress);
    const close = () => flow.close('journey');
    return (
        <Dialog id="journey" label={t('journey.title')} onBackdropClick={close}>
            <div class="panel narrow">
                <CloseButton onClick={close} />
                <DialogHead kicker={t('journey.kicker')} title={t('journey.title')}>
                    {t('journey.sub', {
                        done: discoveredCount(progress),
                        total: CHAPTER_COUNT,
                        stars: totalStars(progress),
                        max: MAX_STARS
                    })}
                </DialogHead>
                <ol id="journey-list">
                    {CHAPTERS.map((chapter) => (
                        <ChapterEntry key={chapter} chapter={chapter} isNext={chapter === next} />
                    ))}
                </ol>
            </div>
        </Dialog>
    );
}
