// Steckbrief der Minispiele. Der Code jedes Spiels wird erst geladen, wenn seine Startkarte erscheint.
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import type { GameDefinition } from './engine/game.ts';

export type Control = 'hold' | 'click' | 'tap' | 'swipe' | 'space' | 'arrows' | 'mouse';

export interface GameInfo {
    icon: string;
    /** Spieldauer in Sekunden; null = ohne Zeitlimit */
    seconds: number | null;
    /** Farbe des Startknopfs */
    color: string;
    controls: readonly Control[];
    load: () => Promise<GameDefinition>;
}

export const GAMES: Record<ExplorableChapterId, GameInfo> = {
    arrival: {
        icon: '✈️',
        seconds: 15,
        color: '#3a86ff',
        controls: ['hold', 'space', 'tap'],
        load: async () => (await import('./stamp-jet/stamp-jet.ts')).stampJet
    },
    school: {
        icon: '🥷',
        seconds: 15,
        color: '#7b5cff',
        controls: ['swipe', 'hold'],
        load: async () => (await import('./word-ninja/word-ninja.ts')).wordNinja
    },
    career: {
        icon: '🤖',
        seconds: 15,
        color: '#7b5cff',
        controls: ['click', 'tap', 'arrows', 'space'],
        load: async () => (await import('./prompt-factory/prompt-factory.ts')).promptFactory
    },
    lab: {
        icon: '🧺',
        seconds: 15,
        color: '#16a34a',
        controls: ['mouse', 'tap', 'arrows'],
        load: async () => (await import('./skill-rain/skill-rain.ts')).skillRain
    },
    projects: {
        icon: '🏗️',
        seconds: null,
        color: '#f59e0b',
        controls: ['click', 'space', 'tap'],
        load: async () => (await import('./project-stacker/project-stacker.ts')).projectStacker
    },
    lake: {
        icon: '🏄',
        seconds: 15,
        color: '#06b6d4',
        controls: ['mouse', 'swipe', 'arrows'],
        load: async () => (await import('./sup-slalom/sup-slalom.ts')).supSlalom
    }
};

export interface GameResult {
    score: number;
    stars: number;
    isNewBest: boolean;
}
