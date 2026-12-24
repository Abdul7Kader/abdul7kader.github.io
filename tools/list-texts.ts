// Schreibt alle sichtbaren Texte beider Sprachen nach docs/texte.md und meldet Doppelungen:
// gleiche Texte unter verschiedenen Schlüsseln und längere Wortfolgen, die mehrfach vorkommen.
// So wiederholen sich Startseite, Stationen, Finale und Sprüche nicht.
//   npm run texts           schreiben; endet mit Fehler, wenn sich Inhalte doppeln
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { mergeTranslation } from '#backend/domain/merge-translation.ts';
import { DOCUMENTS } from '#backend/documents.ts';
import de from '#application/i18n/locales/de.ts';
import en from '#application/i18n/locales/en.ts';
import { BASE_LANGUAGE, LANGUAGES, type Language } from '#shared/languages.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUTPUT = path.join(ROOT, 'docs/texte.md');
const DICTIONARIES = { de, en };
const LANGUAGE_NAMES: Record<Language, string> = { de: 'Deutsch', en: 'Englisch' };

const PHRASE_WORDS = 5;
const MIN_TEXT_LENGTH = 14;
/** Felder, die niemand liest: Adressen, Symbole, Zahlen, Datumsangaben */
const NOT_A_TEXT =
    /(^|\.)(url|icon|building|github|email|form|start|end|right|progress|pdfFile|code|profileImage|finaleImage|level|items\[\d+\]|strongest\[\d+\]|tech|cefr|date)$/;
/** Gewollt gleich: dieselbe Angabe an Stellen, die nie zusammen zu sehen sind */
const INTENDED: readonly (readonly string[])[] = [
    ['cv.cardStatus', 'cv.availability'],
    ['cv.strengths[0].title', 'cv.experience[0].company'],
    // „Ihr Unternehmen“ ist das Leitmotiv des Finales: Schild, Feld, Platzhalter im Formular und Stationstitel.
    ['ui.world.signs.yourCompany', 'ui.finale.firmLabel', 'ui.contact.companyPlaceholder', 'cv.stations.finale.title']
];

type Entry = [key: string, text: string];
type Match = [text: string, keys: string[]];

function collectTexts(node: unknown, key: string): Entry[] {
    if (typeof node === 'string') return node.trim() && !NOT_A_TEXT.test(key) ? [[key, node]] : [];
    if (Array.isArray(node)) return node.flatMap((item, index) => collectTexts(item, `${key}[${index}]`));
    if (typeof node === 'object' && node !== null)
        return Object.entries(node).flatMap(([name, value]) => collectTexts(value, `${key}.${name}`));
    return [];
}

const normalize = (text: string): string =>
    text
        .toLowerCase()
        .replace(/\{\w+\}/g, '')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();

function phrasesOf(text: string): string[] {
    const words = normalize(text).split(' ');
    return [...new Set(words.slice(PHRASE_WORDS - 1).map((_, start) => words.slice(start, start + PHRASE_WORDS).join(' ')))];
}

/** Alles, was unter mehr als einem Schlüssel steht */
function findRepeated(entries: readonly Entry[], partsOf: (text: string) => string[]): Match[] {
    const keysByPart = new Map<string, string[]>();
    for (const [key, text] of entries) for (const part of partsOf(text)) keysByPart.set(part, [...(keysByPart.get(part) ?? []), key]);
    return [...keysByPart].filter(([, keys]) => keys.length > 1);
}

/** Gleiche Beschriftungen für dieselbe Aktion an mehreren Stellen der Oberfläche sind in Ordnung. */
const isIntended = ([, keys]: Match): boolean =>
    keys.every((key) => key.startsWith('ui.')) ||
    INTENDED.some((group) => group.length === keys.length && group.every((key) => keys.includes(key)));

const codeList = (keys: readonly string[]): string => keys.map((key) => `\`${key}\``).join(', ');
const tableCell = (text: string): string => text.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function describeLanguage(language: Language, entries: readonly Entry[]): { markdown: string[]; problems: string[] } {
    const sameTexts = findRepeated(entries, (text) => (normalize(text).length >= MIN_TEXT_LENGTH ? [normalize(text)] : []));
    const samePhrases = findRepeated(entries, phrasesOf);
    const problems = [
        ...sameTexts.filter((match) => !isIntended(match)).map(([text, keys]) => `Gleicher Text „${text}“: ${codeList(keys)}`),
        ...samePhrases.filter((match) => !isIntended(match)).map(([phrase, keys]) => `Wortfolge „${phrase}“ in ${codeList(keys)}`)
    ];
    const markdown = [
        `## ${LANGUAGE_NAMES[language]} (${entries.length} Texte)`,
        '',
        '### Doppelungen',
        '',
        ...(problems.length ? problems.map((problem) => `- ${problem}`) : ['Keine in den Inhalten gefunden.']),
        '',
        'Gewollt gleich (gleiche Aktion an mehreren Stellen):',
        '',
        ...sameTexts.filter(isIntended).map(([text, keys]) => `- „${text}“: ${codeList(keys)}`),
        '',
        '### Liste',
        '',
        '| Schlüssel | Text |',
        '|---|---|',
        ...entries.map(([key, text]) => `| \`${key}\` | ${tableCell(text)} |`),
        ''
    ];
    return { markdown, problems };
}

const readDocument = async (document: string): Promise<unknown> =>
    JSON.parse(await readFile(path.join(ROOT, 'database', document), 'utf8')) as unknown;

const base = await readDocument(DOCUMENTS.resume(BASE_LANGUAGE));
const reports = await Promise.all(
    LANGUAGES.map(async (language) => {
        const resume = mergeTranslation(base, await readDocument(DOCUMENTS.resume(language)));
        const report = describeLanguage(language, [...collectTexts(DICTIONARIES[language], 'ui'), ...collectTexts(resume, 'cv')]);
        console.log(`${LANGUAGE_NAMES[language]}: ${report.problems.length} Doppelungen`);
        report.problems.forEach((problem) => console.log(`  ${problem}`));
        return report;
    })
);

const intro = [
    '# Alle sichtbaren Texte',
    '',
    'Erzeugt mit `npm run texts` – nicht von Hand bearbeiten.',
    'Zweck: Wiederholungen zwischen Startseite, Stationen, Finale, Sprüchen und Lebenslauf finden.',
    ''
];
await writeFile(OUTPUT, [...intro, ...reports.flatMap(({ markdown }) => markdown)].join('\n'));
if (reports.some(({ problems }) => problems.length)) process.exitCode = 1;
