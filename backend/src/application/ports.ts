// Was die Abläufe von außen brauchen. Umgesetzt in infrastructure/.

/** Liest und schreibt JSON-Dokumente (heute Dateien, austauschbar gegen eine Datenbank) */
export interface DocumentStore {
    read: (path: string) => Promise<unknown>;
    write: (path: string, document: unknown) => Promise<void>;
}

export interface ContributionWindow {
    total: number;
    private: number;
}

export interface GithubProfile {
    id: string;
    createdAt: string;
    calendarTotal: number;
    days: [date: string, count: number][];
    publicRepositories: number;
    /** zuletzt aktualisierte öffentliche Repositories (owner/name), ohne Kopien fremder Projekte */
    recentRepositories: string[];
}

export interface GithubCommit {
    repo: string;
    message: string;
    date: string;
    url: string;
}

export interface GithubGateway {
    loadProfile: (login: string) => Promise<GithubProfile>;
    /** Gehört das Zugriffs-Token der Person selbst? Nur dann sind private Projekte sichtbar. */
    ownsToken: (login: string) => Promise<boolean>;
    /** Commits in einem Zeitraum (höchstens ein Jahr), davon in privaten Projekten */
    countCommits: (login: string, from: Date, to: Date) => Promise<ContributionWindow>;
    countPrivateRepositories: (login: string) => Promise<number>;
    loadCommits: (repository: string, authorId: string) => Promise<GithubCommit[]>;
}

export interface Logger {
    info: (message: string) => void;
    warn: (message: string) => void;
}
