import { LANGUAGES } from '#shared/languages.ts';
import { THEMES } from '#application/theme.ts';
import { useApp, useI18n, useStore } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';
import { THEME_ICON } from '../../theme/theme-icon.ts';

/** Sprache und Farbmodus oben rechts auf dem Startbildschirm */
export function PreferenceButtons() {
    const { i18n, sound, theme } = useApp().services;
    const { t, language } = useI18n();
    const currentTheme = useStore(theme);
    return (
        <div class="start-tools" role="group" aria-label={t('start.langGroup')}>
            {LANGUAGES.map((option) => (
                <button
                    type="button"
                    key={option}
                    class="seg-btn"
                    lang={option}
                    aria-pressed={option === language}
                    onClick={() => {
                        sound.play('click');
                        void i18n.setLanguage(option);
                    }}
                >
                    {option.toUpperCase()}
                </button>
            ))}
            <span class="seg-sep" aria-hidden="true" />
            {THEMES.map((option) => (
                <button
                    type="button"
                    key={option}
                    class="seg-btn icon"
                    title={t(`theme.${option}`)}
                    aria-label={t(`theme.${option}`)}
                    aria-pressed={option === currentTheme}
                    onClick={() => {
                        sound.play('click');
                        theme.choose(option);
                    }}
                >
                    <Icon name={THEME_ICON[option]} />
                </button>
            ))}
        </div>
    );
}
