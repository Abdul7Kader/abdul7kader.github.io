/** Sprachen der Seite. Die erste ist die Grundlage: Fehlt anderswo ein Text, gilt ihrer. */
export const LANGUAGES = ['de', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const BASE_LANGUAGE: Language = LANGUAGES[0];

export const isLanguage = (value: unknown): value is Language => LANGUAGES.includes(value as Language);
