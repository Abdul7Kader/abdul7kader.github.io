// Steckbrief der Minispiele. Der Code jedes Spiels wird erst geladen, wenn es gestartet wird.
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';

export interface GameInfo { icon: string; /** Spieldauer in Sekunden; null = ohne Zeitlimit */ seconds: number | null }

export const GAMES: Record<ExplorableChapterId, GameInfo> = {
    arrival: { icon: '✈️', seconds: 15 },
    school: { icon: '🥷', seconds: 15 },
    career: { icon: '🤖', seconds: 15 },
    lab: { icon: '🧺', seconds: 15 },
    projects: { icon: '🏗️', seconds: null },
    lake: { icon: '🏄', seconds: 15 }
};

export interface GameResult { score: number; stars: number; isNewBest: boolean }
