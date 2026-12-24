import { useCallback, useRef, useState } from 'preact/hooks';
import type { Project } from '#shared/contracts/resume.ts';
import { projectStage, type ProjectStage } from '#domain/resume/ratings.ts';
import { useApp, useI18n, useResume } from '../../../app-context.ts';
import { ExternalLink } from '../../../components/external-link.tsx';
import { Icon } from '../../../components/icon.tsx';
import { ProgressBar } from '../../../components/progress-bar.tsx';
import { ProjectQuarter, type QuarterControls } from '../../quarter/project-quarter.tsx';
import { formatEmployer, formatMonth } from '../../../format.ts';
import type { FactsProps } from '../facts-step.tsx';

const STAGES: ProjectStage[] = ['done', 'build', 'base'];

function FounderCard() {
    const { t } = useI18n();
    const { founderRole } = useResume().profile;
    if (!founderRole) return null;
    return (
        <div class="role-card">
            <span class="kicker">{t('facts.ownCompanySince', { since: formatMonth(founderRole.period.start) })}</span>
            <strong>{founderRole.role}</strong>
            <span>{formatEmployer(founderRole)}</span>
        </div>
    );
}

interface ProjectCardProps {
    project: Project;
    selected: boolean;
    onSelect: () => void;
    cardRef: (element: HTMLElement | null) => void;
}

function ProjectCard({ project, selected, onSelect, cardRef }: ProjectCardProps) {
    const { t } = useI18n();
    const stage = projectStage(project);
    const label = project.stage ?? t(`projects.stage.${stage}`, { pct: project.progress });
    return (
        <article
            class={`project pv-card ${selected ? 'sel' : ''}`}
            tabIndex={0}
            ref={cardRef}
            onClick={onSelect}
            onKeyDown={(event) => {
                if (event.key === 'Enter' && event.target === event.currentTarget) onSelect();
            }}
        >
            <div class="pv-head">
                <span class="kicker">{project.tag}</span>
                <span class={`tag ${stage}`}>{label}</span>
            </div>
            <strong>{project.title}</strong>
            <ProgressBar barClass="pv-bar" class={stage} percent={project.progress} />
            <p>{project.detail}</p>
            {project.tech && <small class="pv-tech">{project.tech}</small>}
            {project.link ? (
                <ExternalLink class="pv-link" href={project.link}>
                    {t('facts.view')} <Icon name="external" />
                </ExternalLink>
            ) : (
                <span class="pv-soon">{t('facts.linkSoon')}</span>
            )}
        </article>
    );
}

export function ProjectFacts({ rewarded }: FactsProps) {
    const { device, sound } = useApp().services;
    const { t } = useI18n();
    const { projects } = useResume().resume;
    const [selected, setSelected] = useState<number | null>(null);
    const quarter = useRef<QuarterControls>(null);
    const cards = useRef<(HTMLElement | null)[]>([]);

    const showCard = useCallback((index: number) => {
        sound.play('click');
        setSelected(index);
        cards.current[index]?.scrollIntoView({ behavior: device.prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    }, []);

    const walkToBuilding = (index: number) => {
        setSelected(index);
        quarter.current?.walkTo(index);
    };

    return (
        <>
            <FounderCard />
            <h3>
                {t('facts.quarter')} <small class="h-note">{rewarded ? t('facts.quarterReward') : t('facts.quarterTap')}</small>
            </h3>
            <ProjectQuarter projects={projects} animateConstruction={rewarded} controls={quarter} onSelect={showCard} />
            <div class="pv-legend">
                {STAGES.map((stage) => (
                    <span class={stage} key={stage}>
                        {t(`projects.legend.${stage}`)}
                    </span>
                ))}
            </div>
            <div class="projects">
                {projects.map((project, index) => (
                    <ProjectCard
                        key={project.title}
                        project={project}
                        selected={index === selected}
                        onSelect={() => walkToBuilding(index)}
                        cardRef={(element) => {
                            cards.current[index] = element;
                        }}
                    />
                ))}
            </div>
        </>
    );
}
