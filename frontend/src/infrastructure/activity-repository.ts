import type { ActivityReport, ActivityRepository } from '#application/ports.ts';
import { fetchActivity } from './api-client.ts';
import { loadPublicEvents } from './public-events.ts';

/** Zuerst die Zahlen des Backends, sonst die öffentlichen Ereignisse, sonst nichts (dann bleibt der Link zum Profil) */
export function createActivityRepository(baseUrl: string): ActivityRepository {
    return {
        async load(login): Promise<ActivityReport | null> {
            try {
                const activity = await fetchActivity(baseUrl);
                if (activity.days.length) return { source: 'backend', ...activity };
            } catch {
                /* weiter mit den öffentlichen Ereignissen */
            }
            try {
                return await loadPublicEvents(login);
            } catch {
                return null;
            }
        }
    };
}
