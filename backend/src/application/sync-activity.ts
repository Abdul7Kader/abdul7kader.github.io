// Ablauf „GitHub-Zahlen abrufen“: Kalender, Übersichtszahlen und letzte Commits sammeln und als ein Dokument ablegen.
// Private Projekte erscheinen nur als Zahl – nie mit Namen oder Commit-Texten.
import { activitySchema, type Activity, type CommitWindows } from '#shared/contracts/activity.ts';
import { bestDay, currentStreak, longestStreak } from '#shared/domain/activity-statistics.ts';
import { DOCUMENTS } from '../documents.ts';
import { monthsBefore, yearsSince } from '../domain/time-windows.ts';
import type { ContributionWindow, DocumentStore, GithubCommit, GithubGateway, GithubProfile, Logger } from './ports.ts';

const MAX_REPOSITORIES = 8;
const MAX_COMMITS = 6;

interface Dependencies {
    github: GithubGateway;
    database: DocumentStore;
    logger: Logger;
}

async function countCommitWindows(github: GithubGateway, login: string, createdAt: string, now: Date) {
    const inLastMonths = (months: number) => github.countCommits(login, monthsBefore(now, months), now);
    const [months3, months6, months12, years] = await Promise.all([
        inLastMonths(3),
        inLastMonths(6),
        inLastMonths(12),
        Promise.all(yearsSince(new Date(createdAt), now).map(([from, to]) => github.countCommits(login, from, to)))
    ]);
    const select = (field: keyof ContributionWindow): CommitWindows => ({
        total: years.reduce((sum, year) => sum + year[field], 0),
        months3: months3[field],
        months6: months6[field],
        months12: months12[field]
    });
    return { all: select('total'), private: select('private') };
}

async function loadRecentCommits({ github, logger }: Dependencies, profile: GithubProfile): Promise<GithubCommit[]> {
    const perRepository = await Promise.all(
        profile.recentRepositories.slice(0, MAX_REPOSITORIES).map(async (repository) => {
            try {
                return await github.loadCommits(repository, profile.id);
            } catch (error) {
                logger.warn(`Übersprungen: ${repository} (${(error as Error).message})`);
                return [];
            }
        })
    );
    return perRepository
        .flat()
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, MAX_COMMITS);
}

export async function syncActivity(login: string, dependencies: Dependencies, now = new Date()): Promise<Activity> {
    const { github, database, logger } = dependencies;
    const [profile, ownsToken] = await Promise.all([github.loadProfile(login), github.ownsToken(login)]);
    const [commitCounts, commits, privateRepositories] = await Promise.all([
        countCommitWindows(github, login, profile.createdAt, now),
        loadRecentCommits(dependencies, profile),
        ownsToken ? github.countPrivateRepositories(login) : null
    ]);
    const { days } = profile;
    const activity = activitySchema.parse({
        login,
        generated: now.toISOString(),
        total: profile.calendarTotal,
        currentStreak: currentStreak(days),
        longestStreak: longestStreak(days),
        best: bestDay(days),
        days,
        commits,
        summary: {
            since: profile.createdAt.slice(0, 10),
            includesPrivate: ownsToken || commitCounts.private.total > 0,
            commits: commitCounts.all,
            privateCommits: commitCounts.private,
            repos: { public: profile.publicRepositories, private: privateRepositories }
        }
    });
    await database.write(DOCUMENTS.activity, activity);
    logger.info(
        `${activity.total} Beiträge, Commits gesamt ${commitCounts.all.total} (davon privat ${commitCounts.private.total}${ownsToken ? '' : ', ohne persönliches Token'})`
    );
    return activity;
}
