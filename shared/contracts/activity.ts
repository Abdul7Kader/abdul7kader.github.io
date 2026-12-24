// Aufbau der GitHub-Zahlen (database/activity/github.json, API: activity.json).
import { z } from 'zod';

const count = z.int().nonnegative();
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Commits gesamt und in den letzten 3, 6 und 12 Monaten */
const commitWindows = z.strictObject({ total: count, months3: count, months6: count, months12: count });

export const activitySchema = z.strictObject({
    login: z.string(),
    generated: z.iso.datetime(),
    total: count,
    currentStreak: count,
    longestStreak: count,
    best: z.strictObject({ date: isoDay, count }).nullable(),
    /** [Tag, Anzahl der Beiträge], ältester zuerst */
    days: z.array(z.tuple([isoDay, count])),
    commits: z.array(z.strictObject({ repo: z.string(), message: z.string(), date: z.string(), url: z.string() })),
    summary: z.strictObject({
        since: isoDay,
        /** Sind Beiträge aus privaten Projekten mitgezählt? (nur als Zahl, nie mit Namen) */
        includesPrivate: z.boolean(),
        commits: commitWindows,
        privateCommits: commitWindows,
        repos: z.strictObject({ public: count, private: count.nullable() })
    })
});

export type Activity = z.infer<typeof activitySchema>;
export type ActivityDay = Activity['days'][number];
export type RecentCommit = Activity['commits'][number];
export type CommitWindows = z.infer<typeof commitWindows>;
