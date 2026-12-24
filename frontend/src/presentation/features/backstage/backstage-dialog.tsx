// Easter Egg „Hinter den Kulissen“: erscheint, sobald alle Skill-Sterne gesammelt sind.
import { useEffect, useRef } from 'preact/hooks';
import { CHAPTER_COUNT } from '#domain/progress/progress.ts';
import { useApp, useI18n } from '../../app-context.ts';
import { CloseButton, Dialog, DialogHead } from '../../components/dialog.tsx';
import { GAMES } from '../../games/catalog.ts';

const FACTS = [
    { key: 'engine', symbol: '🎮' },
    { key: 'drawn', symbol: '🎨' },
    { key: 'architecture', symbol: '📦' },
    { key: 'tests', symbol: '🧪' },
    { key: 'rest', symbol: '😴' }
] as const;

export function BackstageDialog() {
    const {
        flow,
        services: { sound },
        world
    } = useApp();
    const { t } = useI18n();
    const backButton = useRef<HTMLButtonElement>(null);
    useEffect(() => backButton.current?.focus({ preventScroll: true }), []);
    const params = { games: Object.keys(GAMES).length, stars: world.skillCount, chapters: CHAPTER_COUNT };
    const close = () => flow.close('backstage');
    return (
        <Dialog id="backstage" label={t('backstage.title')}>
            <div class="panel narrow">
                <CloseButton onClick={close} />
                <DialogHead kicker={t('backstage.kicker')} title={t('backstage.title')} />
                <p class="bs-intro">{t('backstage.intro')}</p>
                <ul class="bs-facts">
                    {FACTS.map(({ key, symbol }) => (
                        <li key={key}>
                            <span aria-hidden="true">{symbol}</span>
                            <span>{t(`backstage.${key}`, params)}</span>
                        </li>
                    ))}
                </ul>
                <p class="bs-outro">{t('backstage.outro')}</p>
                <div class="bs-foot">
                    <button
                        type="button"
                        ref={backButton}
                        class="btn primary"
                        onClick={() => {
                            sound.play('click');
                            close();
                        }}
                    >
                        {t('station.backToWorld')}
                    </button>
                </div>
            </div>
        </Dialog>
    );
}
