import type { Activity } from '#shared/contracts/activity.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = DAY_MS / 24;
const LAST_DAY = Date.parse('2026-11-10T12:00:00Z');
const DAYS = 371;
/** Einfacher Zufallsgenerator mit festem Startwert: Die Bilder sehen bei jedem Lauf gleich aus. */
const LEHMER = { seed: 7, factor: 16_807, modulus: 2_147_483_647 };

/** Erfundene Zahlen für die GitHub-Kacheln */
export function sampleActivity(): Activity {
    let { seed } = LEHMER;
    const random = () => (seed = (seed * LEHMER.factor) % LEHMER.modulus) / LEHMER.modulus;
    const days = Array.from({ length: DAYS }, (_, index): [string, number] => {
        const date = new Date(LAST_DAY - (DAYS - 1 - index) * DAY_MS).toISOString().slice(0, 10);
        const chance = random();
        return [date, chance < 0.45 ? 0 : Math.floor(chance * chance * 14)];
    });
    const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS).toISOString();
    return {
        login: 'Abdul7Kader',
        generated: hoursAgo(5),
        total: days.reduce((sum, [, count]) => sum + count, 0),
        currentStreak: 4,
        longestStreak: 12,
        best: { date: days[200]?.[0] ?? '2026-05-24', count: 23 },
        days,
        summary: {
            since: '2023-02-01',
            includesPrivate: true,
            commits: { total: 1874, months3: 212, months6: 455, months12: 903 },
            privateCommits: { total: 1210, months3: 150, months6: 301, months12: 640 },
            repos: { public: 6, private: 9 }
        },
        commits: [
            {
                repo: 'Abdul7Kader/abdul7kader.github.io',
                message: 'Beispiel-Commit',
                date: hoursAgo(2),
                url: 'https://github.com/Abdul7Kader'
            }
        ]
    };
}
