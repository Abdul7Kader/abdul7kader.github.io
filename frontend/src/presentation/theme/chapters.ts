// Erscheinungsbild der Kapitel: Farben (Dialogkopf, Minimap, HUD), Abzeichen und Emoji in der Spielwelt.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import type { IconName } from '../components/icon.tsx';

export interface ChapterAppearance {
    colors: readonly [string, string];
    icon: IconName;
    emoji: string;
}

export const CHAPTER_APPEARANCE: Record<ChapterId, ChapterAppearance> = {
    arrival: { colors: ['#3a86ff', '#22b8e6'], icon: 'globe', emoji: '✈️' },
    school: { colors: ['#ff7a3d', '#ffb02e'], icon: 'school', emoji: '🎓' },
    career: { colors: ['#0fa89a', '#21c7a8'], icon: 'users', emoji: '🏢' },
    lab: { colors: ['#16a34a', '#0ea5a4'], icon: 'cpu', emoji: '💻' },
    projects: { colors: ['#f59e0b', '#f0532f'], icon: 'rocket', emoji: '🏗️' },
    lake: { colors: ['#0891b2', '#3a86ff'], icon: 'heart', emoji: '🏄' },
    finale: { colors: ['#f59e0b', '#ef4462'], icon: 'trophy', emoji: '🏆' }
};
