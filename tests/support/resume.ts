// Der echte Lebenslauf aus der Datenbank, geprüft wie im Betrieb.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { resumeSchema, type Resume } from '#shared/contracts/resume.ts';
import type { Language } from '#shared/languages.ts';
import { mergeTranslation } from '#backend/domain/merge-translation.ts';

const DIRECTORY = path.resolve(import.meta.dirname, '../../database/resume');

export const readResumeDocument = (language: Language): unknown =>
    JSON.parse(readFileSync(path.join(DIRECTORY, `${language}.json`), 'utf8'));
export const loadResume = (language: Language): Resume =>
    resumeSchema.parse(
        language === 'de' ? readResumeDocument('de') : mergeTranslation(readResumeDocument('de'), readResumeDocument(language))
    );
