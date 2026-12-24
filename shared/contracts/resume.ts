// Aufbau der Lebenslauf-Daten. Das Schema prüft die Dokumente aus database/resume/ und liefert zugleich die Typen.
// Das Frontend nutzt nur die Typen – die Prüfung läuft im Backend und kostet im Browser nichts.
import { z } from 'zod';
import { EXPLORABLE_CHAPTERS, FINALE } from './chapters.ts';
import { CONTENT_ICONS } from './icons.ts';

export const BUILDING_TYPES = ['shop', 'studio', 'refinery', 'stadium', 'restaurant', 'drivingschool'] as const;
/** Sprachniveau nach dem Gemeinsamen Europäischen Referenzrahmen */
export const LANGUAGE_LEVELS = ['native', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'] as const;
const MAX_PROGRESS_PERCENT = 100;

const text = z.string().trim().min(1);
/** Darf leer sein: Die Oberfläche blendet den Eintrag dann aus. */
const optionalText = z.string();

/** Monat (2021-09) oder nur Jahr (2026) */
const month = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'erwartet JJJJ oder JJJJ-MM');
/** Zeitraum; end = null heißt: läuft noch */
const periodSchema = z.strictObject({ start: month, end: month.nullable() });

const icon = z.enum(CONTENT_ICONS);

const questionSchema = z
    .strictObject({ question: text, options: z.array(text).min(2).max(4), right: z.int().nonnegative(), reveal: text })
    .refine((ask) => ask.right < ask.options.length, { error: 'right zeigt auf keine vorhandene Antwort', path: ['right'] });

const chapterSchema = z.strictObject({
    title: text,
    era: text,
    badge: text,
    story: text,
    ask: questionSchema.optional(),
    value: text.optional(),
    teaser: text.optional()
});
const finaleSchema = z.strictObject({ title: text, era: text, story: text, teaser: text.optional(), questions: z.array(text) });

export const resumeSchema = z.strictObject({
    name: text,
    firstName: text,
    contactName: text,
    title: text,
    cardRole: text,
    cardStatus: text,
    location: text,
    tagline: text,
    availability: text,
    summary: text,
    contact: z.strictObject({ email: optionalText, phone: optionalText, linkedin: optionalText, github: optionalText, form: optionalText }),
    strengths: z.array(z.strictObject({ icon, title: text, text })),
    aiSkills: z.array(z.strictObject({ name: text, text })),
    facts: z.array(text),
    stations: z.strictObject({
        ...(Object.fromEntries(EXPLORABLE_CHAPTERS.map((id) => [id, chapterSchema])) as Record<
            (typeof EXPLORABLE_CHAPTERS)[number],
            typeof chapterSchema
        >),
        [FINALE]: finaleSchema
    }),
    hobbies: z.array(z.strictObject({ name: text, icon })),
    volunteer: z.array(z.strictObject({ date: text, title: text, role: text, icon, text })),
    extras: z.array(z.strictObject({ name: text, text })),
    education: z.array(
        z.strictObject({
            period: periodSchema,
            title: text,
            institution: text,
            graduation: text.optional(),
            bullets: z.array(text).optional(),
            languageCourse: z.boolean().optional()
        })
    ),
    travels: z.strictObject({
        /** Heimatländer, einzeln und als Beschriftung */
        home: z.array(text),
        homeLabel: text,
        arrival: z.strictObject({ date: text, label: text }),
        visited: z.array(text)
    }),
    skills: z.array(z.strictObject({ name: text, items: z.array(text), strongest: z.array(text), note: optionalText })),
    languages: z.array(z.strictObject({ name: text, level: text, cefr: z.enum(LANGUAGE_LEVELS) })),
    experience: z.array(
        z.strictObject({
            period: periodSchema,
            role: text,
            company: text,
            location: text,
            bullets: z.array(text).optional(),
            /** Hinweis unter der Stelle, z. B. „100 % ohne KI-Werkzeuge“ */
            badge: text.optional(),
            note: text.optional(),
            /** eigenes Unternehmen · zählt als Softwareentwicklung (für „seit X Jahren Entwickler“) */
            founder: z.boolean().optional(),
            development: z.boolean().optional()
        })
    ),
    projects: z.array(
        z.strictObject({
            title: text,
            tag: text,
            tech: optionalText,
            detail: text,
            stage: text.optional(),
            link: optionalText,
            progress: z.number().min(0).max(MAX_PROGRESS_PERCENT),
            building: z.enum(BUILDING_TYPES)
        })
    ),
    links: z.array(z.strictObject({ title: text, note: text, url: optionalText, icon })),
    traits: z.array(text),
    profileImage: text,
    finaleImage: text
});

export type Resume = z.infer<typeof resumeSchema>;
export type ChapterContent = z.infer<typeof chapterSchema>;
export type FinaleContent = z.infer<typeof finaleSchema>;
export type Period = z.infer<typeof periodSchema>;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];
export type Question = z.infer<typeof questionSchema>;
export type Experience = Resume['experience'][number];
export type Education = Resume['education'][number];
export type Project = Resume['projects'][number];
export type Skill = Resume['skills'][number];
export type SpokenLanguage = Resume['languages'][number];
export type BuildingType = (typeof BUILDING_TYPES)[number];
