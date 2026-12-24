// Vertrag zwischen Backend und Frontend: unter welcher Adresse welche Daten liegen.
// Das Backend schreibt genau diese Pfade, das Frontend liest sie.
import type { Language } from './languages.ts';
import type { MapView } from './contracts/map.ts';

const API_ROOT = 'api/v1';

export const API_PATHS = {
    resume: (language: Language) => `${API_ROOT}/resume/${language}.json`,
    activity: `${API_ROOT}/activity.json`,
    map: (view: MapView) => `${API_ROOT}/maps/${view}.json`
} as const;
