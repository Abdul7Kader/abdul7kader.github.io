import { CHAPTER_COUNT, discoveredCount, isLocked } from '#domain/progress/progress.ts';
import { useApp, useI18n, useProgress, useResume, useStore } from '../../app-context.ts';
import { TextWithKeys } from '../../components/rich-text.tsx';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';

/** „Betreten“-Knopf, sobald die Spielfigur vor einer Tür steht */
function EnterButton() {
    const {
        flow,
        services: { device },
        world
    } = useApp();
    const { t } = useI18n();
    const { resume } = useResume();
    const progress = useProgress();
    const chapter = useStore(world.nearbyChapter);
    if (!chapter) return null;
    if (isLocked(progress, chapter)) {
        return (
            <button type="button" id="action-btn" class="locked" onClick={flow.enterNearby}>
                🔒 <span>{t('hud.lockedOpen', { n: CHAPTER_COUNT - discoveredCount(progress) })}</span>
            </button>
        );
    }
    return (
        <button type="button" id="action-btn" onClick={flow.enterNearby}>
            <span class="ab-ic">{CHAPTER_APPEARANCE[chapter].emoji}</span>
            <span>
                <small>{t('hud.enter')}</small>
                {resume.stations[chapter].title}
            </span>
            {!device.hasTouch && <kbd>E</kbd>}
        </button>
    );
}

function ControlsHint() {
    const {
        flow,
        services: { device }
    } = useApp();
    const { t } = useI18n();
    if (!useStore(flow.controlsHint)) return null;
    return (
        <div id="controls-hint">
            <span>
                <TextWithKeys text={t(device.hasTouch ? 'hud.hintTouch' : 'hud.hintKeys')} />
            </span>
        </div>
    );
}

/** Unten in der Mitte: entweder der Knopf oder der Steuerungshinweis */
export function Hints() {
    const nearby = useStore(useApp().world.nearbyChapter);
    return nearby ? <EnterButton /> : <ControlsHint />;
}
