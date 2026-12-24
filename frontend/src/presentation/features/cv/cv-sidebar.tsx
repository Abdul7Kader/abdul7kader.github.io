import type { Project } from '#shared/contracts/resume.ts';
import { LANGUAGE_LEVEL_PERCENT, projectStage } from '#domain/resume/ratings.ts';
import { useI18n, useResume } from '../../app-context.ts';
import { ProgressBar } from '../../components/progress-bar.tsx';

function ProjectItem({ project }: { project: Project }) {
    const { t } = useI18n();
    const { title, tech, detail, progress } = project;
    const stage = projectStage(project);
    return (
        <li>
            <strong>{title}</strong> <em class={`cv-stage ${stage}`}>{project.stage ?? t(`projects.stage.${stage}`, { pct: progress })}</em>
            {tech && <small>{tech}</small>}
            <span>{detail}</span>
        </li>
    );
}

/** Rechte Spalte: Kenntnisse, Projekte, Sprachen, Interessen */
export function CvSidebar() {
    const { t } = useI18n();
    const {
        resume: { projects, hobbies, extras },
        profile: { skills, languages, countries }
    } = useResume();
    return (
        <aside>
            <h2>{t('cv.skills')}</h2>
            {skills.map(({ name, items, note }) => (
                <section key={name}>
                    <h4>{name}</h4>
                    <p class="cv-chips">
                        {items.map((item) => (
                            <span key={item}>{item}</span>
                        ))}
                    </p>
                    {note && <p class="cv-note">{note}</p>}
                </section>
            ))}
            <h2>{t('cv.projects')}</h2>
            <ul class="cv-projects">
                {projects.map((project) => (
                    <ProjectItem key={project.title} project={project} />
                ))}
            </ul>
            <h2>{t('cv.languages')}</h2>
            {languages.map(({ name, level, cefr }) => (
                <div class="cv-lang" key={name}>
                    <div>
                        <strong>{name}</strong>
                        <span>{level}</span>
                    </div>
                    <ProgressBar percent={LANGUAGE_LEVEL_PERCENT[cefr]} />
                </div>
            ))}
            <h2>{t('cv.interests')}</h2>
            <p class="cv-travel">{hobbies.map(({ name }) => name).join(' · ')}</p>
            <h2>{t('cv.travel')}</h2>
            <p class="cv-travel">
                <strong>{t('cv.countries', { n: countries.length })}</strong> – {countries.join(', ')}
            </p>
            <h2>{t('cv.more')}</h2>
            <ul class="cv-plain">
                {extras.map(({ name, text }) => (
                    <li key={name}>
                        <strong>{name}:</strong> {text}
                    </li>
                ))}
            </ul>
        </aside>
    );
}
