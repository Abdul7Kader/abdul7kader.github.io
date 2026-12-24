import { describe, expect, it } from 'vitest';
import de from '#application/i18n/locales/de.ts';
import en from '#application/i18n/locales/en.ts';
import { createTranslator } from '#application/i18n/translator.ts';

/** Bei diesen Texten steht in Einzahl oder Mehrzahl absichtlich kein Platzhalter. */
const PLURAL_FORMS = /\.(zero|one|other)$/;

/** Alle Einträge als [Schlüssel, Text oder Liste] */
function entriesOf(node: object, prefix = ''): [string, unknown][] {
    return Object.entries(node).flatMap(([key, value]: [string, unknown]) =>
        typeof value === 'object' && value !== null && !Array.isArray(value)
            ? entriesOf(value, `${prefix}${key}.`)
            : [[prefix + key, value] as [string, unknown]]
    );
}
const describeForm = (value: unknown): string => (Array.isArray(value) ? `Liste mit ${value.length}` : typeof value);
const placeholdersIn = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();

describe('Wörterbücher', () => {
    const [german, english] = [new Map(entriesOf(de)), new Map(entriesOf(en))];

    it('haben dieselben Schlüssel in derselben Form', () => {
        const forms = (entries: Map<string, unknown>) => Object.fromEntries([...entries].map(([key, value]) => [key, describeForm(value)]));
        expect(forms(english)).toEqual(forms(german));
    });
    it('benutzen je Text dieselben Platzhalter', () => {
        const different = [...german]
            .filter(([key, text]) => !PLURAL_FORMS.test(key) && typeof text === 'string')
            .filter(([key, text]) => placeholdersIn(text as string).join() !== placeholdersIn(english.get(key) as string).join())
            .map(([key]) => key);
        expect(different).toEqual([]);
    });
    it('haben keine leeren Texte', () => {
        expect([...german, ...english].filter(([, text]) => text === '')).toEqual([]);
    });
});

describe('Übersetzer', () => {
    const t = createTranslator(de);
    it('setzt Platzhalter ein', () => {
        expect(t('games.combo', { m: 3 })).toBe('COMBO ×3');
    });
});
