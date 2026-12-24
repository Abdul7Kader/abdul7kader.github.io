// Kennzahlen aus dem Beitrags-Kalender. Genutzt vom Backend (täglicher Abruf) und vom Frontend (Rückfall ohne Backend-Daten).
import type { ActivityDay } from '../contracts/activity.ts';

/** Aktuelle Serie in Tagen. Ist heute noch nichts passiert, zählt die Serie bis gestern. */
export function currentStreak(days: readonly ActivityDay[]): number {
    const activeToday = (days.at(-1)?.[1] ?? 0) > 0;
    const finished = activeToday ? days : days.slice(0, -1);
    const lastGap = finished.findLastIndex(([, count]) => count === 0);
    return finished.length - 1 - lastGap;
}

export function longestStreak(days: readonly ActivityDay[]): number {
    let longest = 0;
    let run = 0;
    for (const [, count] of days) {
        run = count ? run + 1 : 0;
        longest = Math.max(longest, run);
    }
    return longest;
}

/** Aktivster Tag (bei Gleichstand der frühere) oder null, wenn es keine Beiträge gibt */
export function bestDay(days: readonly ActivityDay[]): { date: string; count: number } | null {
    let best: ActivityDay | null = null;
    for (const day of days) if (day[1] > (best?.[1] ?? 0)) best = day;
    return best && { date: best[0], count: best[1] };
}

export const totalContributions = (days: readonly ActivityDay[]): number => days.reduce((sum, [, count]) => sum + count, 0);
