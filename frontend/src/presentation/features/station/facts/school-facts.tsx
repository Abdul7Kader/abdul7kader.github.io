import { isCurrent } from '#domain/resume/period.ts';
import { LANGUAGE_LEVEL_PERCENT } from '#domain/resume/ratings.ts';
import { useI18n, useResume } from '../../../app-context.ts';
import { ProgressBar } from '../../../components/progress-bar.tsx';
import { formatPeriod, formatSchool } from '../../../format.ts';
import { Timeline } from './timeline.tsx';

export function SchoolFacts() {
    const i18n = useI18n();
    const { t } = i18n;
    const { education, languages } = useResume().profile;
    const entries = education.map((entry) => ({
        date: formatPeriod(entry.period, i18n),
        title: entry.title,
        subtitle: formatSchool(entry),
        current: isCurrent(entry.period),
        bullets: entry.bullets
    }));
    return (
        <>
            <h3>{t('facts.educationPath')}</h3>
            <Timeline entries={entries} currentLabel={t('facts.current')} />
            <h3>{t('facts.languagesToday')}</h3>
            <div class="langs">
                {languages.map(({ name, level, cefr }) => (
                    <div class="lang" key={name}>
                        <div class="lang-top">
                            <strong>{name}</strong>
                            <span>{level}</span>
                        </div>
                        <ProgressBar percent={LANGUAGE_LEVEL_PERCENT[cefr]} />
                    </div>
                ))}
            </div>
        </>
    );
}
