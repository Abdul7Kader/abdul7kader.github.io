import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { gameRecord } from '#domain/progress/progress.ts';
import { useI18n, useProgress } from '../../app-context.ts';
import { GAMES, type Control } from '../catalog.ts';

const CONTROL_ICONS: Record<Control, string> = { hold: '🖱️', click: '🖱️', mouse: '🖱️', tap: '👆', swipe: '👆', space: '⌨️', arrows: '⌨️' };

interface IntroCardProps {
    chapter: ExplorableChapterId;
    onStart: () => void;
}

export function IntroCard({ chapter, onStart }: IntroCardProps) {
    const { t } = useI18n();
    const { best, stars } = gameRecord(useProgress(), chapter);
    const { icon, seconds, controls } = GAMES[chapter];
    return (
        <div class="arc-card intro">
            <div class="arc-icon">{icon}</div>
            <h3>{t(`games.${chapter}.name`)}</h3>
            <p>{t(`games.${chapter}.goal`)}</p>
            <div class="arc-keys">
                {controls.map((control) => (
                    <span class="arc-key" key={control}>
                        <b>{CONTROL_ICONS[control]}</b>
                        {t(`games.controls.${control}`)}
                    </span>
                ))}
            </div>
            <p class="arc-why">{t(`games.${chapter}.why`)}</p>
            <button type="button" class="arc-go" onClick={onStart}>
                <span>▶</span> {t('games.play')}
            </button>
            <small class="arc-meta">
                {seconds === null ? t('games.noLimit') : t('games.seconds', { n: seconds })} ·{' '}
                {best ? `${t('games.best', { n: best })} ${'★'.repeat(stars)}` : t('games.noGameOver')}
            </small>
        </div>
    );
}
