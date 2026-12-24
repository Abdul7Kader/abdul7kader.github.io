// Texte der Oberfläche holen: Platzhalter ersetzen und Einzahl/Mehrzahl wählen.
import type { Dictionary, ListKey, TextKey } from './text-keys.ts';

export type TextParams = Record<string, string | number>;
interface PluralForms {
    zero?: string;
    one?: string;
    other: string;
}

export interface Translator {
    (key: TextKey, params?: TextParams): string;
    list: <K extends ListKey>(key: K) => ListValue<K>;
}
type ListValue<K extends ListKey> = K extends `${infer Group}.${infer Rest}`
    ? Group extends keyof Dictionary
        ? Rest extends keyof Dictionary[Group]
            ? Dictionary[Group][Rest]
            : never
        : never
    : never;

const PLACEHOLDER = /\{(\w+)\}/g;

const lookup = (dictionary: Dictionary, key: string): unknown =>
    key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dictionary);

function choosePlural(forms: PluralForms, count: unknown): string {
    if (count === 0 && forms.zero !== undefined) return forms.zero;
    if (count === 1 && forms.one !== undefined) return forms.one;
    return forms.other;
}

export function createTranslator(dictionary: Dictionary): Translator {
    const translate = (key: TextKey, params: TextParams = {}): string => {
        const entry = lookup(dictionary, key);
        const text = typeof entry === 'string' ? entry : choosePlural(entry as PluralForms, params.n);
        return text.replace(PLACEHOLDER, (placeholder, name: string) => String(params[name] ?? placeholder));
    };
    return Object.assign(translate, { list: <K extends ListKey>(key: K) => lookup(dictionary, key) as ListValue<K> });
}
