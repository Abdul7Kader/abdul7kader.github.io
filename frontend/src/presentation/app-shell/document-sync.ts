import type { I18n } from '#application/i18n/i18n.ts';
import type { Theme } from '#application/ports.ts';
import type { ThemeService } from '#application/theme.ts';

/** Farbe der Browserleiste auf dem Handy */
const BROWSER_BAR: Record<Theme, string> = { light: '#0d1530', dark: '#0b1020' };

const setMeta = (name: string, content: string): void => document.querySelector(`meta[name="${name}"]`)?.setAttribute('content', content);

/** Hält Sprache, Farbmodus, Titel und Beschreibung des Dokuments aktuell. */
export function syncDocument(i18n: I18n, theme: ThemeService): void {
    const applyTheme = (current: Theme) => {
        document.documentElement.dataset.theme = current;
        setMeta('theme-color', BROWSER_BAR[current]);
    };
    const applyLanguage = () => {
        const { language, t } = i18n.get();
        document.documentElement.lang = language;
        document.title = t('meta.title');
        setMeta('description', t('meta.description'));
    };
    applyTheme(theme.get());
    applyLanguage();
    theme.subscribe(applyTheme);
    i18n.subscribe(applyLanguage);
}
