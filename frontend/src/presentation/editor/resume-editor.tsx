// Hilft beim Bearbeiten der Inhalte und erzeugt die Datei für database/resume/. Die Seite speichert nichts:
// Veröffentlicht wird erst, was im Repository landet. Deshalb braucht sie auch keine Anmeldung.
import { useState } from 'preact/hooks';
import { resumeSchema, type Resume } from '#shared/contracts/resume.ts';
import { BASE_LANGUAGE, LANGUAGES, type Language } from '#shared/languages.ts';
import { translationDifference } from '#domain/resume/translation-difference.ts';
import { FieldEditor } from './field-editor.tsx';
import { SECTIONS } from './fields.ts';
import { LinkBuilder } from './link-builder.tsx';

const LANGUAGE_NAMES: Record<Language, string> = { de: 'Deutsch', en: 'Englisch' };
const INDENT = 4;
const COPIED_MS = 2000;

const fileOf = (language: Language): string => `database/resume/${language}.json`;

/** Dieselbe Prüfung wie im Backend: Was hier durchgeht, lässt sich auch veröffentlichen. */
function findProblems(resume: Resume): string[] {
    const result = resumeSchema.safeParse(resume);
    return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join(' → ')}: ${message}`);
}

function Result({ resume, base, language }: { resume: Resume; base: Resume; language: Language }) {
    const [isCopied, setCopied] = useState(false);
    const problems = findProblems(resume);
    if (problems.length) {
        return (
            <section class="result">
                <h2>Noch zu korrigieren</h2>
                <ul class="error">
                    {problems.map((problem) => (
                        <li key={problem}>{problem}</li>
                    ))}
                </ul>
            </section>
        );
    }
    const content = language === BASE_LANGUAGE ? resume : translationDifference(base, resume);
    const json = `${JSON.stringify(content, null, INDENT)}\n`;
    const copy = async () => {
        await navigator.clipboard.writeText(json);
        setCopied(true);
        setTimeout(() => setCopied(false), COPIED_MS);
    };
    return (
        <section class="result">
            <h2>Ergebnis für {fileOf(language)}</h2>
            <p class="muted">
                Kopieren, den Inhalt der Datei damit ersetzen und committen.{' '}
                {language !== BASE_LANGUAGE && 'Enthalten ist nur, was von der deutschen Fassung abweicht.'}
            </p>
            <textarea class="json" rows={12} readOnly value={json} aria-label="Ergebnis" />
            <button type="button" onClick={() => void copy()}>
                {isCopied ? 'Kopiert ✓' : 'Kopieren'}
            </button>
        </section>
    );
}

export function ResumeEditor({ resumes, siteUrl }: { resumes: Record<Language, Resume>; siteUrl: string }) {
    const [language, setLanguage] = useState<Language>(BASE_LANGUAGE);
    const [drafts, setDrafts] = useState(resumes);
    const resume = drafts[language];
    const change = (key: keyof Resume, value: unknown) =>
        setDrafts((current) => ({ ...current, [language]: { ...current[language], [key]: value } }));
    return (
        <>
            <h1>Inhalte bearbeiten</h1>
            <p class="muted">Diese Seite speichert nichts. Sie prüft die Eingaben und erzeugt die Datei, die ins Repository gehört.</p>
            <LinkBuilder siteUrl={siteUrl} />
            <div class="languages" role="group" aria-label="Sprache der Inhalte">
                {LANGUAGES.map((option) => (
                    <button type="button" key={option} aria-pressed={option === language} onClick={() => setLanguage(option)}>
                        {LANGUAGE_NAMES[option]}
                    </button>
                ))}
            </div>
            {SECTIONS.map(({ title, fields }) => (
                <section key={title}>
                    <h2>{title}</h2>
                    {fields.map((field) => (
                        <FieldEditor
                            key={`${language}-${field.key}`}
                            field={field}
                            value={resume[field.key]}
                            onChange={(value) => change(field.key, value)}
                        />
                    ))}
                </section>
            ))}
            <Result resume={resume} base={drafts[BASE_LANGUAGE]} language={language} />
        </>
    );
}
