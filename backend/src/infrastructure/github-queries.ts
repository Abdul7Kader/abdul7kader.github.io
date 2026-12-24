// Abfragen an die GraphQL-Schnittstelle von GitHub.

export const PROFILE_QUERY = `query($login: String!) {
  user(login: $login) {
    id createdAt
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
    repositories(first: 12, privacy: PUBLIC, ownerAffiliations: [OWNER, COLLABORATOR], orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes { nameWithOwner isFork }
    }
    publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: [OWNER], isFork: false) { totalCount }
  }
}`;

export const VIEWER_QUERY = 'query { viewer { login } }';

export const COMMIT_COUNT_QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) { contributionsCollection(from: $from, to: $to) {
    totalCommitContributions restrictedContributionsCount
    commitContributionsByRepository(maxRepositories: 100) { repository { isPrivate } contributions { totalCount } }
  } }
}`;

export const PRIVATE_REPOSITORIES_QUERY = `query($login: String!) {
  user(login: $login) { repositories(privacy: PRIVATE, ownerAffiliations: [OWNER], isFork: false) { totalCount } }
}`;

export const RECENT_COMMITS_QUERY = `query($owner: String!, $name: String!, $author: ID!) {
  repository(owner: $owner, name: $name) {
    defaultBranchRef { target { ... on Commit { history(first: 5, author: { id: $author }) {
      nodes { messageHeadline committedDate url }
    } } } }
  }
}`;
