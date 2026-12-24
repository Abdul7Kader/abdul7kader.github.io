// Regeln des Fortschritts: welches Kapitel als nächstes kommt und wann sich das Finale öffnet.
import { EXPLORABLE_CHAPTERS, FINALE, type ChapterId, type ExplorableChapterId } from '#shared/contracts/chapters.ts';

export interface Answer {
    choice: number;
    right: boolean;
}
export interface GameRecord {
    stars: number;
    best: number;
}

export interface Progress {
    started: boolean;
    visited: ReadonlySet<ChapterId>;
    answers: Readonly<Partial<Record<ExplorableChapterId, Answer>>>;
    records: Readonly<Partial<Record<ExplorableChapterId, GameRecord>>>;
    collectedSkills: readonly string[];
    /** Firma des Besuchers: aus dem Link (?firma=…), dem Finale oder dem Kontaktformular */
    company: string;
}

export const MAX_STARS_PER_GAME = 3;
export const CHAPTER_COUNT = EXPLORABLE_CHAPTERS.length;
export const MAX_STARS = CHAPTER_COUNT * MAX_STARS_PER_GAME;
const NO_RECORD: GameRecord = { stars: 0, best: 0 };

export const isExplorable = (id: ChapterId): id is ExplorableChapterId => id !== FINALE;

export const discoveredCount = (progress: Progress): number => EXPLORABLE_CHAPTERS.filter((id) => progress.visited.has(id)).length;
export const allDiscovered = (progress: Progress): boolean => discoveredCount(progress) === CHAPTER_COUNT;
export const isLocked = (progress: Progress, id: ChapterId): boolean => id === FINALE && !allDiscovered(progress);

/** Nächstes offenes Kapitel, zuletzt das Finale; null, wenn alles entdeckt ist */
export function nextChapter(progress: Progress): ChapterId | null {
    return EXPLORABLE_CHAPTERS.find((id) => !progress.visited.has(id)) ?? (progress.visited.has(FINALE) ? null : FINALE);
}

export const gameRecord = (progress: Progress, id: ExplorableChapterId): GameRecord => progress.records[id] ?? NO_RECORD;
export const totalStars = (progress: Progress): number => EXPLORABLE_CHAPTERS.reduce((sum, id) => sum + gameRecord(progress, id).stars, 0);

export const answeredCount = (progress: Progress): number => Object.keys(progress.answers).length;
export const rightAnswerCount = (progress: Progress): number => Object.values(progress.answers).filter((answer) => answer.right).length;

/** Bestwerte werden nur besser, nie schlechter. */
export function improveRecord(previous: GameRecord, score: number, stars: number): GameRecord {
    return { best: Math.max(previous.best, score), stars: Math.max(previous.stars, stars) };
}
