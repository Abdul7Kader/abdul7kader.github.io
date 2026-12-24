import type { GithubGateway } from '../application/ports.ts';
import { COMMIT_COUNT_QUERY, PRIVATE_REPOSITORIES_QUERY, PROFILE_QUERY, RECENT_COMMITS_QUERY, VIEWER_QUERY } from './github-queries.ts';

const ENDPOINT = 'https://api.github.com/graphql';
const USER_AGENT = 'cv-activity';

interface Count {
    totalCount: number;
}
interface ProfileResponse {
    user: {
        id: string;
        createdAt: string;
        contributionsCollection: {
            contributionCalendar: {
                totalContributions: number;
                weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
            };
        };
        repositories: { nodes: { nameWithOwner: string; isFork: boolean }[] };
        publicRepos: Count;
    };
}
interface CommitCountResponse {
    user: {
        contributionsCollection: {
            totalCommitContributions: number;
            restrictedContributionsCount: number;
            commitContributionsByRepository: { repository: { isPrivate: boolean }; contributions: Count }[];
        };
    };
}
interface RecentCommitsResponse {
    repository: {
        defaultBranchRef: {
            target: { history?: { nodes: { messageHeadline: string; committedDate: string; url: string }[] } } | null;
        } | null;
    } | null;
}

export function createGithubGateway(token: string, request: typeof fetch = fetch): GithubGateway {
    async function query<T>(text: string, variables: Record<string, unknown> = {}): Promise<T> {
        const response = await request(ENDPOINT, {
            method: 'POST',
            headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
            body: JSON.stringify({ query: text, variables })
        });
        const body = (await response.json()) as { data?: T; errors?: unknown };
        if (!response.ok || body.errors || !body.data)
            throw new Error(`GitHub antwortet mit ${response.status}: ${JSON.stringify(body.errors ?? body)}`);
        return body.data;
    }

    return {
        async loadProfile(login) {
            const { user } = await query<ProfileResponse>(PROFILE_QUERY, { login });
            const calendar = user.contributionsCollection.contributionCalendar;
            return {
                id: user.id,
                createdAt: user.createdAt,
                calendarTotal: calendar.totalContributions,
                days: calendar.weeks.flatMap((week) => week.contributionDays).map((day) => [day.date, day.contributionCount]),
                publicRepositories: user.publicRepos.totalCount,
                recentRepositories: user.repositories.nodes
                    .filter((repository) => !repository.isFork)
                    .map((repository) => repository.nameWithOwner)
            };
        },

        async ownsToken(login) {
            try {
                const { viewer } = await query<{ viewer: { login: string } }>(VIEWER_QUERY);
                return viewer.login.toLowerCase() === login.toLowerCase();
            } catch {
                return false; // Token der GitHub Action: gehört keiner Person
            }
        },

        async countCommits(login, from, to) {
            const { user } = await query<CommitCountResponse>(COMMIT_COUNT_QUERY, {
                login,
                from: from.toISOString(),
                to: to.toISOString()
            });
            const collection = user.contributionsCollection;
            // „restricted“: private Beiträge, die das Token nicht im Detail sehen darf
            const restricted = collection.restrictedContributionsCount;
            const visiblePrivate = collection.commitContributionsByRepository
                .filter((entry) => entry.repository.isPrivate)
                .reduce((sum, entry) => sum + entry.contributions.totalCount, 0);
            return { total: collection.totalCommitContributions + restricted, private: visiblePrivate + restricted };
        },

        async countPrivateRepositories(login) {
            const { user } = await query<{ user: { repositories: Count } }>(PRIVATE_REPOSITORIES_QUERY, { login });
            return user.repositories.totalCount;
        },

        async loadCommits(repository, authorId) {
            const [owner, name] = repository.split('/');
            const data = await query<RecentCommitsResponse>(RECENT_COMMITS_QUERY, { owner, name, author: authorId });
            const commits = data.repository?.defaultBranchRef?.target?.history?.nodes ?? [];
            return commits.map((commit) => ({
                repo: repository,
                message: commit.messageHeadline,
                date: commit.committedDate,
                url: commit.url
            }));
        }
    };
}
