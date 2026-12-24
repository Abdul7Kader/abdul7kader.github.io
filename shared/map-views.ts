// Ansichten der Weltkarte. Bewusst ohne Zod, damit der Browser die Prüf-Bibliothek nicht mitlädt.
export const MAP_VIEWS = ['europe', 'world'] as const;
export type MapView = (typeof MAP_VIEWS)[number];
