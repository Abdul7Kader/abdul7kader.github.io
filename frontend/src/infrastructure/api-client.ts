// Zugriff auf die eigene API. baseUrl ist nötig, weil auch Unterseiten (/links/) sie benutzen.
import { API_PATHS } from '#shared/api.ts';
import type { Activity } from '#shared/contracts/activity.ts';
import type { MapData } from '#shared/contracts/map.ts';
import type { MapView } from '#shared/map-views.ts';
import type { Resume } from '#shared/contracts/resume.ts';
import type { MapRepository, ResumeRepository } from '#application/ports.ts';
import { fetchJson } from './http.ts';

export function createResumeRepository(baseUrl: string): ResumeRepository {
    return { load: (language) => fetchJson<Resume>(baseUrl + API_PATHS.resume(language)) };
}

export function createMapRepository(baseUrl: string): MapRepository {
    const cache = new Map<MapView, Promise<MapData>>();
    return {
        load(view) {
            let map = cache.get(view);
            if (!map) {
                map = fetchJson<MapData>(baseUrl + API_PATHS.map(view));
                cache.set(view, map);
                map.catch(() => cache.delete(view)); // nach einem Fehler darf es ein neuer Versuch richten
            }
            return map;
        }
    };
}

/** Immer beim Server nachfragen: Die Zahlen ändern sich täglich unter derselben Adresse. */
export const fetchActivity = (baseUrl: string): Promise<Activity> =>
    fetchJson<Activity>(baseUrl + API_PATHS.activity, { cache: 'no-cache' });
