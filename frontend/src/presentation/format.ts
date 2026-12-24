// Anzeige von Datum, Zahl und Zeitraum in der gewählten Sprache.
import type { Education, Experience, Period } from '#shared/contracts/resume.ts';
import type { I18nState } from '#application/i18n/i18n.ts';

const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;
const DAY_S = 24 * HOUR_S;
const DAYS_PER_MONTH = 30;

/** Mittags gelesen fällt ein Kalendertag in keiner Zeitzone auf den Vortag. */
export const atNoon = (isoDay: string): Date => new Date(`${isoDay}T12:00:00`);

/** „09.2021“ oder nur „2026“ */
export const formatMonth = (month: string): string => month.split('-').reverse().join('.');

/** „09.2021 - heute“ */
export function formatPeriod({ start, end }: Period, { t }: I18nState): string {
    return `${formatMonth(start)} - ${end ? formatMonth(end) : t('time.today')}`;
}

export const formatNumber = (value: number, { locale }: I18nState): string => value.toLocaleString(locale);

/** „12. Okt.“ */
export const formatShortDate = (isoDay: string, { locale }: I18nState): string =>
    atNoon(isoDay).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
export const formatMonthName = (date: Date, { locale }: I18nState): string => date.toLocaleDateString(locale, { month: 'short' });

/** „vor 2 Tagen“ */
export function formatAgo(isoDate: string, { locale, t }: I18nState): string {
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const seconds = (Date.now() - Date.parse(isoDate)) / 1000;
    if (seconds < HOUR_S) return t('time.justNow');
    if (seconds < DAY_S) return relative.format(-Math.round(seconds / HOUR_S), 'hour');
    const days = Math.round(seconds / DAY_S);
    return days < DAYS_PER_MONTH ? relative.format(-days, 'day') : relative.format(-Math.round(days / DAYS_PER_MONTH), 'month');
}

export const formatEmployer = (job: Experience): string => `${job.company}, ${job.location}`;
export const formatSchool = (entry: Education): string => [entry.institution, entry.graduation].filter(Boolean).join(' · ');
