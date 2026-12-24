// Der Ablauf: Der Mensch steuert, der KI-Agent unterstützt. Erst planen, dann entwickeln, immer prüfen.
import type { TextKey } from '#application/i18n/text-keys.ts';

export interface Card {
    label: TextKey;
    icon: string;
    color: string;
    /** Störkarte: Meldung, wenn man sie nimmt */
    warning?: TextKey;
}

export const STEPS: readonly Card[] = [
    { label: 'games.career.steps.requirement', icon: '🎯', color: '#7b5cff' },
    { label: 'games.career.steps.plan', icon: '🗺️', color: '#3a86ff' },
    { label: 'games.career.steps.code', icon: '🤖', color: '#0e9f9a' },
    { label: 'games.career.steps.review', icon: '🧑‍💻', color: '#e08600' },
    { label: 'games.career.steps.tests', icon: '✅', color: '#16a34a' }
];
export const TRAPS: readonly Card[] = [
    { label: 'games.career.traps.unchecked', icon: '⚠️', color: '#8b93a3', warning: 'games.career.trapMsg.unchecked' },
    { label: 'games.career.traps.unclear', icon: '❓', color: '#9aa1ad', warning: 'games.career.trapMsg.unclear' }
];
