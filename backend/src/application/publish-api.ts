// Ablauf „API veröffentlichen“: Daten lesen, prüfen, Sprachen zusammenführen und als fertige Antworten ablegen.
import type { ZodType } from 'zod';
import { API_PATHS } from '#shared/api.ts';
import { activitySchema } from '#shared/contracts/activity.ts';
import { mapSchema } from '#shared/contracts/map.ts';
import { MAP_VIEWS } from '#shared/map-views.ts';
import { resumeSchema, type Resume } from '#shared/contracts/resume.ts';
import { BASE_LANGUAGE, LANGUAGES, type Language } from '#shared/languages.ts';
import { mergeTranslation } from '../domain/merge-translation.ts';
import { findTranslationGaps } from '../domain/resume-consistency.ts';
import { DOCUMENTS } from '../documents.ts';
import type { DocumentStore } from './ports.ts';

export class InvalidDataError extends Error {
    override name = 'InvalidDataError';
}

function validate<T>(schema: ZodType<T>, document: unknown, source: string): T {
    const result = schema.safeParse(document);
    if (result.success) return result.data;
    const problems = result.error.issues.map((issue) => `  ${issue.path.join('.') || '(Dokument)'}: ${issue.message}`);
    throw new InvalidDataError(`${source} ist fehlerhaft:\n${problems.join('\n')}`);
}

async function loadResumes(database: DocumentStore): Promise<Record<Language, Resume>> {
    const base = await database.read(DOCUMENTS.resume(BASE_LANGUAGE));
    const entries = await Promise.all(
        LANGUAGES.map(async (language) => {
            const source = DOCUMENTS.resume(language);
            const document = language === BASE_LANGUAGE ? base : mergeTranslation(base, await database.read(source));
            return [language, validate(resumeSchema, document, source)] as const;
        })
    );
    const resumes = Object.fromEntries(entries) as Record<Language, Resume>;
    for (const language of LANGUAGES) {
        const gaps = findTranslationGaps(resumes[BASE_LANGUAGE], resumes[language]);
        if (gaps.length) throw new InvalidDataError(`${DOCUMENTS.resume(language)} passt nicht zur Grundsprache:\n  ${gaps.join('\n  ')}`);
    }
    return resumes;
}

/** Alle API-Antworten erzeugen: [Pfad, Inhalt] */
export async function buildApi(database: DocumentStore): Promise<[path: string, document: unknown][]> {
    const [resumes, activity, maps] = await Promise.all([
        loadResumes(database),
        database.read(DOCUMENTS.activity).then((document) => validate(activitySchema, document, DOCUMENTS.activity)),
        Promise.all(
            MAP_VIEWS.map(
                async (view) =>
                    [API_PATHS.map(view), validate(mapSchema, await database.read(DOCUMENTS.map(view)), DOCUMENTS.map(view))] as [
                        string,
                        unknown
                    ]
            )
        )
    ]);
    return [
        ...LANGUAGES.map((language) => [API_PATHS.resume(language), resumes[language]] as [string, unknown]),
        [API_PATHS.activity, activity],
        ...maps
    ];
}

export async function publishApi(database: DocumentStore, output: DocumentStore): Promise<number> {
    const documents = await buildApi(database);
    await Promise.all(documents.map(([path, document]) => output.write(path, document)));
    return documents.length;
}
