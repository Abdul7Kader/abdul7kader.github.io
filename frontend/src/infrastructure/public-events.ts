// Ausweg, falls das Backend keine Zahlen liefert: die öffentlichen Ereignisse der letzten 90 Tage direkt von GitHub.
import type { ActivityDay, RecentCommit } from '#shared/contracts/activity.ts';
import { bestDay, currentStreak, totalContributions } from '#shared/domain/activity-statistics.ts';
import type { ActivityReport } from '#application/ports.ts';
import { fetchJson } from './http.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 90;
const MAX_EVENTS = 100;
const MAX_COMMITS = 6;
const ISO_DAY_LENGTH = 10;

interface GithubEvent {
    type: string;
    created_at: string;
    repo: { name: string };
    payload?: { size?: number; commits?: { message: string }[] };
}

const isoDay = (date: Date): string => date.toISOString().slice(0, ISO_DAY_LENGTH);
/** Ein Push zählt so viel, wie er Commits enthält, alles andere einmal. */
const contributionsOf = ({ type, payload }: GithubEvent): number =>
    type === 'PushEvent' ? Math.max(1, payload?.size ?? payload?.commits?.length ?? 1) : 1;

function emptyCalendar(now: Date): Map<string, number> {
    const calendar = new Map<string, number>();
    for (let age = HISTORY_DAYS; age >= 0; age--) calendar.set(isoDay(new Date(now.getTime() - age * DAY_MS)), 0);
    return calendar;
}

const toCommit = (event: GithubEvent): RecentCommit => ({
    repo: event.repo.name,
    message: event.payload?.commits?.at(-1)?.message.split('\n')[0] ?? '',
    date: event.created_at,
    url: `https://github.com/${event.repo.name}`
});

export async function loadPublicEvents(login: string, now = new Date()): Promise<ActivityReport | null> {
    const events = await fetchJson<GithubEvent[]>(
        `https://api.github.com/users/${encodeURIComponent(login)}/events/public?per_page=${MAX_EVENTS}`,
        { headers: { Accept: 'application/vnd.github+json' } }
    );
    const calendar = emptyCalendar(now);
    for (const event of events) {
        const day = event.created_at.slice(0, ISO_DAY_LENGTH);
        const count = calendar.get(day);
        if (count !== undefined) calendar.set(day, count + contributionsOf(event));
    }
    const days: ActivityDay[] = [...calendar];
    const total = totalContributions(days);
    if (!total) return null;
    const commits = events
        .filter((event) => event.type === 'PushEvent')
        .slice(0, MAX_COMMITS)
        .map(toCommit);
    return { source: 'public-events', login, days, commits, total, currentStreak: currentStreak(days), best: bestDay(days) };
}
