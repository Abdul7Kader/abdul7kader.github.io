import { describe, expect, it, vi } from 'vitest';
import type { GithubGateway } from '#backend/application/ports.ts';
import { syncActivity } from '#backend/application/sync-activity.ts';
import { DOCUMENTS } from '#backend/documents.ts';
import { createMemoryStore } from '../../support/memory-document-store.ts';

const NOW = new Date('2026-05-10T08:00:00Z');
const commit = (repo: string, date: string) => ({ repo, message: 'Änderung', date, url: `https://github.com/${repo}` });

const createGithub = (overrides: Partial<GithubGateway> = {}): GithubGateway => ({
    loadProfile: () =>
        Promise.resolve({
            id: 'u1',
            createdAt: '2025-01-01T00:00:00Z',
            calendarTotal: 9,
            publicRepositories: 2,
            recentRepositories: ['a/eins', 'a/zwei'],
            days: [
                ['2026-05-08', 0],
                ['2026-05-09', 4],
                ['2026-05-10', 5]
            ]
        }),
    ownsToken: () => Promise.resolve(false),
    countCommits: () => Promise.resolve({ total: 10, private: 3 }),
    countPrivateRepositories: () => Promise.resolve(7),
    loadCommits: (repository) => Promise.resolve([commit(repository, repository === 'a/eins' ? '2026-05-01' : '2026-05-09')]),
    ...overrides
});

function run(overrides: Partial<GithubGateway> = {}) {
    const database = createMemoryStore();
    const logger = { info: vi.fn(), warn: vi.fn() };
    return { database, logger, result: syncActivity('abdul', { github: createGithub(overrides), database, logger }, NOW) };
}

describe('GitHub-Zahlen abrufen', () => {
    it('zählt Jahre zusammen, sortiert Commits und legt das Ergebnis ab', async () => {
        const { database, result } = run();
        const activity = await result;
        expect(activity.summary.commits).toEqual({ total: 20, months3: 10, months6: 10, months12: 10 }); // zwei Jahresfenster zu je 10
        expect(activity.commits.map(({ repo }) => repo)).toEqual(['a/zwei', 'a/eins']);
        expect(activity.best).toEqual({ date: '2026-05-10', count: 5 });
        expect(database.documents.get(DOCUMENTS.activity)).toEqual(activity);
    });
    it('nennt die Zahl privater Projekte nur mit dem eigenen Token', async () => {
        expect((await run().result).summary.repos.private).toBeNull();
        expect((await run({ ownsToken: () => Promise.resolve(true) }).result).summary.repos.private).toBe(7);
    });
    it('überspringt ein Repository, das nicht antwortet', async () => {
        const { logger, result } = run({
            loadCommits: (repository) =>
                repository === 'a/eins' ? Promise.reject(new Error('404')) : Promise.resolve([commit(repository, '2026-05-09')])
        });
        expect((await result).commits).toHaveLength(1);
        expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('a/eins'));
    });
    it('lässt das alte Dokument stehen, wenn GitHub ausfällt', async () => {
        const { database, result } = run({ loadProfile: () => Promise.reject(new Error('502')) });
        await expect(result).rejects.toThrow('502');
        expect(database.documents.size).toBe(0);
    });
});
