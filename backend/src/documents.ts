// Wo die Dokumente innerhalb von database/ liegen.
import type { MapView } from '#shared/contracts/map.ts';
import type { Language } from '#shared/languages.ts';

export const DOCUMENTS = {
    resume: (language: Language) => `resume/${language}.json`,
    activity: 'activity/github.json',
    map: (view: MapView) => `maps/${view}.json`
} as const;
