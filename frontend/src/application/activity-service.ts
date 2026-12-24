import type { ActivityReport, ActivityRepository } from './ports.ts';

export interface ActivityService {
    load: () => Promise<ActivityReport | null>;
}

/** Lädt die GitHub-Zahlen höchstens einmal je Besuch – sie erscheinen an mehreren Stellen. */
export function createActivityService(repository: ActivityRepository, githubLogin: () => string): ActivityService {
    let report: Promise<ActivityReport | null> | undefined;
    return { load: () => (report ??= repository.load(githubLogin())) };
}
