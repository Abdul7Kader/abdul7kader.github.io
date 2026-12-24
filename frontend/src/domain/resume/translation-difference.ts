// Gegenstück zu backend/src/domain/merge-translation.ts: Was unterscheidet eine Übersetzung von der Grundsprache?
import type { Resume } from '#shared/contracts/resume.ts';

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isSame = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Objekte werden Feld für Feld verglichen, Listen als Ganzes – genau so setzt das Backend sie wieder zusammen. */
function difference(base: Fields, translation: Fields): Fields {
    const changed = Object.entries(translation).filter(([key, value]) => !isSame(base[key], value));
    return Object.fromEntries(
        changed.map(([key, value]) => {
            const original = base[key];
            return [key, isObject(original) && isObject(value) ? difference(original, value) : value];
        })
    );
}

export const translationDifference = (base: Resume, translation: Resume): Fields => difference(base, translation);
