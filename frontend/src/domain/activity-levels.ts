// Farbstufen des Beitrags-Kalenders: 0 = nichts, 1–4 nach den Vierteln der aktiven Tage (wie auf GitHub).
import type { ActivityDay } from '#shared/contracts/activity.ts';

export const DAYS_PER_WEEK = 7;
export const ACTIVITY_LEVELS = [0, 1, 2, 3, 4] as const;
const QUARTILES = [0.25, 0.5, 0.75];

/** Liefert eine Funktion Anzahl → Stufe, passend zu den Tagen */
export function createLevelScale(days: readonly ActivityDay[]): (count: number) => number {
    const active = days
        .map(([, count]) => count)
        .filter(Boolean)
        .sort((a, b) => a - b);
    const limits = QUARTILES.map((share) => active[Math.min(active.length - 1, Math.floor(share * active.length))] ?? 1);
    return (count) => (count ? 1 + limits.filter((limit) => count > limit).length : 0);
}

export function recentLevels(days: readonly ActivityDay[], weeks: number): number[] {
    const recent = days.slice(-weeks * DAYS_PER_WEEK);
    const levelOf = createLevelScale(recent);
    return recent.map(([, count]) => levelOf(count));
}

/** Tage in Wochenspalten (Sonntag oben); fehlende Tage der ersten Woche sind null */
export function toWeeks(days: readonly ActivityDay[]): (ActivityDay | null)[][] {
    if (!days[0]) return [];
    const leadingGaps = new Date(`${days[0][0]}T12:00:00`).getDay();
    const cells = [...Array<null>(leadingGaps).fill(null), ...days];
    return Array.from({ length: Math.ceil(cells.length / DAYS_PER_WEEK) }, (_, week) =>
        cells.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK)
    );
}
