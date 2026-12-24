/** Kapitel in der Reihenfolge des Lebenslaufs. Das letzte öffnet sich erst, wenn alle anderen entdeckt sind. */
export const EXPLORABLE_CHAPTERS = ['arrival', 'school', 'career', 'lab', 'projects', 'lake'] as const;
export const FINALE = 'finale';
export const CHAPTERS = [...EXPLORABLE_CHAPTERS, FINALE] as const;

export type ExplorableChapterId = (typeof EXPLORABLE_CHAPTERS)[number];
export type ChapterId = (typeof CHAPTERS)[number];
