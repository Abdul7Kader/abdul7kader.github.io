// Alle gültigen Textschlüssel als Typ. Ein Tippfehler oder ein fehlender Text fällt damit schon beim Prüfen des Codes auf.
import type german from './locales/de.ts';

interface PluralForms {
    zero?: string;
    one?: string;
    other: string;
}

/** Andere Sprachen haben denselben Aufbau; nur die Mehrzahlformen dürfen abweichen. */
type Translated<T> = T extends string
    ? string
    : T extends { other: string }
      ? PluralForms
      : T extends readonly (infer Item)[]
        ? Translated<Item>[]
        : { [K in keyof T]: Translated<T[K]> };

export type Dictionary = Translated<typeof german>;

type Paths<T, Match, Prefix extends string = ''> = {
    [K in keyof T & string]: T[K] extends Match
        ? `${Prefix}${K}`
        : T[K] extends string | PluralForms | readonly unknown[]
          ? never
          : Paths<T[K], Match, `${Prefix}${K}.`>;
}[keyof T & string];

export type TextKey = Paths<Dictionary, string | PluralForms>;
export type ListKey = Paths<Dictionary, readonly unknown[]>;
