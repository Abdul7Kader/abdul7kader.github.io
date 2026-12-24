// Eine Übersetzung enthält nur, was sie anders sagt als die Grundsprache.
type JsonObject = { [key: string]: unknown };

const isObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value);
const isMissing = (value: unknown): boolean => value === undefined || value === null || value === '';

/** Objekte werden Feld für Feld ergänzt, Listen und einfache Werte ganz ersetzt. */
export function mergeTranslation(base: unknown, translation: unknown): unknown {
    if (isMissing(translation)) return base;
    if (!isObject(base) || !isObject(translation)) return translation;
    const merged: JsonObject = { ...base };
    for (const [key, value] of Object.entries(translation)) merged[key] = mergeTranslation(base[key], value);
    return merged;
}
