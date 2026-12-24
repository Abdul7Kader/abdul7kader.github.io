import { BASE_LANGUAGE, isLanguage, LANGUAGES, type Language } from '#shared/languages.ts';
import { createStore, type ReadableStore } from '../store.ts';
import type { SettingsStorage } from '../ports.ts';
import type { Dictionary } from './text-keys.ts';
import { createTranslator, type Translator } from './translator.ts';

// Nur die gewählte Sprache wird geladen.
const DICTIONARIES: Record<Language, () => Promise<{ default: Dictionary }>> = {
    de: () => import('./locales/de.ts'),
    en: () => import('./locales/en.ts')
};
export const LOCALES: Record<Language, string> = { de: 'de-DE', en: 'en-GB' };

export const loadTranslator = async (language: Language): Promise<Translator> => createTranslator((await DICTIONARIES[language]()).default);

/** Reihenfolge: Adresszeile, frühere Wahl, Browsersprache, Grundsprache */
export function detectLanguage(requested: string, storage: SettingsStorage, browserLanguages: readonly string[]): Language {
    const candidates = [requested.toLowerCase(), storage.load('language'), ...browserLanguages.map((tag) => tag.slice(0, 2).toLowerCase())];
    return candidates.find(isLanguage) ?? BASE_LANGUAGE;
}

export const otherLanguage = (language: Language): Language =>
    LANGUAGES[(LANGUAGES.indexOf(language) + 1) % LANGUAGES.length] ?? BASE_LANGUAGE;

export interface I18nState {
    language: Language;
    locale: string;
    t: Translator;
}

export interface I18n extends ReadableStore<I18nState> {
    setLanguage: (language: Language) => Promise<void>;
}

/**
 * beforeSwitch lädt, was die neue Sprache außerdem braucht (den Lebenslauf).
 * Gewechselt wird erst, wenn alles da ist – so ist nie eine halb übersetzte Seite zu sehen.
 */
export async function createI18n(
    initial: Language,
    storage: SettingsStorage,
    beforeSwitch: (language: Language) => Promise<void>
): Promise<I18n> {
    const load = async (language: Language): Promise<I18nState> => {
        const [t] = await Promise.all([loadTranslator(language), beforeSwitch(language)]);
        return { language, locale: LOCALES[language], t };
    };
    const store = createStore(await load(initial));
    let latestRequest: Language = initial;
    return {
        get: store.get,
        subscribe: store.subscribe,
        async setLanguage(language) {
            latestRequest = language;
            if (language === store.get().language) return;
            const next = await load(language);
            if (latestRequest !== language) return; // inzwischen wurde noch einmal umgeschaltet
            storage.save('language', language);
            store.set(next);
        }
    };
}
