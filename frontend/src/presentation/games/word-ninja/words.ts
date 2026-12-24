// Inhalt des Spiels: dieselben Wörter in den vier Sprachen, die Abdul spricht
export type WordLanguage = 'de' | 'ar' | 'en' | 'fr';
export type Word = Record<WordLanguage, string>;

export const WORDS: readonly Word[] = [
    { de: 'Hallo', ar: 'مرحبا', en: 'Hello', fr: 'Bonjour' },
    { de: 'Danke', ar: 'شكراً', en: 'Thanks', fr: 'Merci' },
    { de: 'Freund', ar: 'صديق', en: 'Friend', fr: 'Ami' },
    { de: 'Arbeit', ar: 'عمل', en: 'Work', fr: 'Travail' },
    { de: 'Zukunft', ar: 'مستقبل', en: 'Future', fr: 'Avenir' },
    { de: 'Erfolg', ar: 'نجاح', en: 'Success', fr: 'Succès' },
    { de: 'Team', ar: 'فريق', en: 'Team', fr: 'Équipe' },
    { de: 'Lernen', ar: 'تعلّم', en: 'Learn', fr: 'Apprendre' },
    { de: 'Welt', ar: 'عالم', en: 'World', fr: 'Monde' },
    { de: 'Familie', ar: 'عائلة', en: 'Family', fr: 'Famille' }
];
/** Selten, zählt mehr: das Wort, mit dem Abduls Weg begann */
export const GOLD_WORD: Word = { de: 'Neuanfang', ar: 'بداية جديدة', en: 'Fresh start', fr: 'Nouveau départ' };

export const LANGUAGE_COLORS: Record<WordLanguage, string> = { ar: '#2a9d8f', en: '#3a86ff', fr: '#e63946', de: '#f4a300' };
export const BACKGROUND_LETTERS = ['A', 'ع', 'é', 'ß', 'Ω', 'ç', 'ä', 'ل'];
