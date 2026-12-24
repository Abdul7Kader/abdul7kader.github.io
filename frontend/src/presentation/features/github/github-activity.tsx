// GitHub-Aktivität: Übersichtszahlen, Beitrags-Kacheln wie im GitHub-Profil und letzte Commits.
import { useEffect, useState } from 'preact/hooks';
import { totalContributions } from '#shared/domain/activity-statistics.ts';
import type { ActivityReport } from '#application/ports.ts';
import { useApp, useI18n, useResume } from '../../app-context.ts';
import { ExternalLink } from '../../components/external-link.tsx';
import { Icon } from '../../components/icon.tsx';
import { formatAgo, formatNumber, formatShortDate } from '../../format.ts';
import { ActivityCalendar } from './activity-calendar.tsx';

const COMPACT_DAYS = 26 * 7;
const MAX_COMMITS = 5;
/** Zeitraum der zweiten Übersichtszahl; die Kacheln zeigen schon das ganze Jahr. */
const OVERVIEW_MONTHS = 6;
const YEAR_LENGTH = 4;

type BackendReport = Extract<ActivityReport, { source: 'backend' }>;

function Figure({ value, label }: { value: string; label: string }) {
    return (
        <div>
            <b>{value}</b>
            <span>{label}</span>
        </div>
    );
}

/** Commits gesamt, letzte Monate, davon privat, Projekte */
function Overview({ summary }: { summary: BackendReport['summary'] }) {
    const i18n = useI18n();
    const { t } = i18n;
    const { commits, privateCommits, includesPrivate, repos, since } = summary;
    const number = (value: number) => formatNumber(value, i18n);
    return (
        <>
            <h4>{t('github.overview')}</h4>
            <div class="gh-stats gh-overview">
                <Figure value={number(commits.total)} label={t('github.commitsTotal', { year: since.slice(0, YEAR_LENGTH) })} />
                <Figure value={number(commits.months6)} label={t('github.commitsMonths', { n: OVERVIEW_MONTHS })} />
                {includesPrivate && <Figure value={number(privateCommits.total)} label={t('github.commitsPrivate')} />}
                {repos.private === null ? (
                    <Figure value={number(repos.public)} label={t('github.projectsPublic')} />
                ) : (
                    <Figure
                        value={number(repos.public + repos.private)}
                        label={t('github.projectsSplit', { pub: repos.public, priv: repos.private })}
                    />
                )}
            </div>
        </>
    );
}

function LatestCommits({ commits }: Pick<ActivityReport, 'commits'>) {
    const i18n = useI18n();
    const { t } = i18n;
    if (!commits.length) return null;
    return (
        <>
            <h4>{t('github.latest')}</h4>
            <ul class="gh-commits">
                {commits.slice(0, MAX_COMMITS).map(({ url, message, repo, date }) => (
                    <li key={url + date}>
                        <ExternalLink href={url}>
                            <span class="gh-msg">{message || t('github.pushed')}</span>
                            <span class="gh-meta">
                                {repo} · {formatAgo(date, i18n)}
                            </span>
                        </ExternalLink>
                    </li>
                ))}
            </ul>
        </>
    );
}

function Report({ report, compact }: { report: ActivityReport; compact: boolean }) {
    const i18n = useI18n();
    const { t } = i18n;
    const { github } = useResume().resume.contact;
    const { days: allDays, best, currentStreak, login } = report;
    const days = compact ? allDays.slice(-COMPACT_DAYS) : allDays;
    const backend = report.source === 'backend' ? report : null;
    const total = totalContributions(days);
    const longSpan = compact ? t('github.span6m') : t('github.spanYear');
    const contributions = t('github.contributions', { span: backend ? longSpan : t('github.span90') });
    return (
        <div class={`gh-act ${compact ? 'compact' : ''}`}>
            <div class="gh-head">
                <span class="gh-logo">
                    <Icon name="github" />
                </span>
                <div>
                    <strong>{t('github.title')}</strong>
                    <small>
                        {login} · {backend ? t('github.updated', { ago: formatAgo(backend.generated, i18n) }) : t('github.public')}
                    </small>
                </div>
                {github && (
                    <ExternalLink class="gh-out" href={github}>
                        {t('github.profile')} <Icon name="external" />
                    </ExternalLink>
                )}
            </div>
            {backend && <Overview summary={backend.summary} />}
            <h4 class="gh-scope">{t(backend?.summary.includesPrivate ? 'github.scopeAll' : 'github.scopePublic')}</h4>
            <div class="gh-stats">
                <Figure value={formatNumber(total, i18n)} label={contributions} />
                <Figure value={String(currentStreak)} label={t('github.streak', { n: currentStreak })} />
                {best && <Figure value={String(best.count)} label={t('github.bestDay', { date: formatShortDate(best.date, i18n) })} />}
            </div>
            <ActivityCalendar days={days} label={`${total} ${contributions}`} />
            {!compact && <LatestCommits commits={report.commits} />}
        </div>
    );
}

/** Ohne Daten bleibt der Bereich leer; onLoaded meldet, dass etwas zu sehen ist. */
export function GithubActivity({ compact = false, onLoaded }: { compact?: boolean; onLoaded?: () => void }) {
    const { activity } = useApp().services;
    const { t } = useI18n();
    const [report, setReport] = useState<ActivityReport | null | undefined>(undefined);
    useEffect(() => {
        let active = true;
        void activity.load().then((loaded) => {
            if (!active) return;
            setReport(loaded);
            if (loaded) onLoaded?.();
        });
        return () => {
            active = false;
        };
    }, []);
    if (report === undefined)
        return (
            <div class="gh-act loading">
                <span class="muted small">{t('github.loading')}</span>
            </div>
        );
    return report && <Report report={report} compact={compact} />;
}
