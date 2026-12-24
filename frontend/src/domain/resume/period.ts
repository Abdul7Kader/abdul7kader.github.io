import type { Period } from '#shared/contracts/resume.ts';

const MONTHS_PER_YEAR = 12;

export const isCurrent = (period: Period): boolean => period.end === null;

/** Monate seit Christi Geburt – macht Zeitpunkte vergleichbar. Nur ein Jahr angegeben: Es zählt der Januar. */
export function monthIndex(month: string): number {
    const [year = 0, monthOfYear = 1] = month.split('-').map(Number);
    return year * MONTHS_PER_YEAR + monthOfYear - 1;
}

/** Laufendes zuerst, sonst das zuletzt Begonnene zuerst */
export function byRecency(a: { period: Period }, b: { period: Period }): number {
    if (isCurrent(a.period) !== isCurrent(b.period)) return isCurrent(a.period) ? -1 : 1;
    return monthIndex(b.period.start) - monthIndex(a.period.start);
}

export function monthsSince(start: string, now: Date): number {
    return now.getFullYear() * MONTHS_PER_YEAR + now.getMonth() - monthIndex(start);
}
