import { isCurrent } from '#domain/resume/period.ts';
import { useI18n, useResume } from '../../../app-context.ts';
import { formatEmployer, formatPeriod } from '../../../format.ts';
import { Timeline } from './timeline.tsx';

export function CareerFacts() {
    const i18n = useI18n();
    const { t } = i18n;
    const entries = useResume().profile.experience.map((job) => ({
        date: formatPeriod(job.period, i18n),
        title: job.role,
        subtitle: formatEmployer(job),
        current: isCurrent(job.period),
        badge: job.badge,
        bullets: job.bullets
    }));
    return (
        <>
            <h3>{t('facts.experience')}</h3>
            <Timeline entries={entries} currentLabel={t('facts.current')} />
        </>
    );
}
