// Projekt-Viertel: eine kleine, begehbare Stadt von oben. Jedes eigene Projekt ist ein Gebäude in seinem Bauzustand.
import type { Ref } from 'preact';
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'preact/hooks';
import type { Project } from '#shared/contracts/resume.ts';
import { projectStage } from '#domain/resume/ratings.ts';
import { useApp, useI18n, useResume } from '../../app-context.ts';
import { ProgressBar } from '../../components/progress-bar.tsx';
import { MAX_PROJECTS } from './layout.ts';
import { connectInput, ZOOM_STEP } from './quarter-input.ts';
import { createPlots } from './quarter-scene.ts';
import { QuarterView } from './quarter-view.ts';

const NARROW_PX = 560;

export interface QuarterControls {
    /** Läuft zum Gebäude eines Projekts */
    walkTo: (index: number) => void;
}

interface ProjectQuarterProps {
    projects: readonly Project[];
    /** Belohnung: Gebäude wachsen beim Öffnen */
    animateConstruction: boolean;
    controls: Ref<QuarterControls>;
    onSelect: (index: number) => void;
}

function useStageLabel(): (project: Project) => string {
    const { t } = useI18n();
    return (project) => project.stage ?? t(`projects.stage.${projectStage(project)}`, { pct: project.progress });
}

/** Karte des Projekts, vor dem die Spielfigur gerade steht */
function NearbyProject({ project, onSelect }: { project: Project; onSelect: () => void }) {
    const { device } = useApp().services;
    const { t } = useI18n();
    const label = useStageLabel();
    const stage = projectStage(project);
    return (
        <button type="button" class="pv-near" onClick={onSelect}>
            <span class="pv-near-head">
                <span class={`tag ${stage}`}>{label(project)}</span>
                <small>{t(device.hasTouch ? 'projects.cardHintTouch' : 'projects.cardHintKeys')}</small>
            </span>
            <strong>{project.title}</strong>
            <ProgressBar barClass="pv-bar" class={stage} percent={project.progress} />
        </button>
    );
}

export function ProjectQuarter({ projects, animateConstruction, controls, onSelect }: ProjectQuarterProps) {
    const { device, i18n, theme } = useApp().services;
    const { t } = useI18n();
    const { firstName } = useResume().resume;
    const stageLabel = useStageLabel();
    const canvas = useRef<HTMLCanvasElement>(null);
    const view = useRef<QuarterView | null>(null);
    const [nearby, setNearby] = useState<number | null>(null);
    const [isHintVisible, setHintVisible] = useState(true);
    const [zoom, setZoom] = useState({ canZoomIn: true, canZoomOut: true });
    const shown = useMemo(() => projects.slice(0, MAX_PROJECTS), [projects]);
    const nearbyProject = nearby === null ? undefined : shown[nearby];

    useEffect(() => {
        if (!canvas.current) return;
        const quarter = new QuarterView(canvas.current, {
            plots: createPlots(shown),
            animateConstruction,
            still: device.prefersReducedMotion,
            getTheme: theme.get,
            getTranslator: () => i18n.get().t,
            onNearbyChange: setNearby,
            onFirstMove: () => setHintVisible(false),
            onZoomChange: setZoom
        });
        connectInput(canvas.current, quarter, onSelect);
        view.current = quarter;
        return () => quarter.destroy();
    }, [shown]);

    useImperativeHandle(controls, () => ({ walkTo: (index) => view.current?.walkToPlot(index) }), []);

    const selectOnEnter = (event: KeyboardEvent) => {
        if ((event.key !== 'Enter' && event.key !== ' ') || nearby === null) return;
        event.preventDefault();
        onSelect(nearby);
    };

    return (
        <>
            <div class="pv-tools">
                <button
                    type="button"
                    aria-label={t('worldmap.zoomOut')}
                    disabled={!zoom.canZoomOut}
                    onClick={() => view.current?.zoomBy(1 / ZOOM_STEP)}
                >
                    −
                </button>
                <button type="button" aria-label={t('worldmap.zoomAllLabel')} onClick={() => view.current?.showAll()}>
                    {t('worldmap.zoomAll')}
                </button>
                <button
                    type="button"
                    aria-label={t('worldmap.zoomIn')}
                    disabled={!zoom.canZoomIn}
                    onClick={() => view.current?.zoomBy(ZOOM_STEP)}
                >
                    +
                </button>
            </div>
            <div class="pv-wrap">
                <canvas
                    ref={canvas}
                    class="pv-cnv"
                    tabIndex={0}
                    role="application"
                    aria-roledescription={t('projects.walkRole')}
                    onKeyDown={selectOnEnter}
                    aria-label={t('projects.quarterAria', {
                        list: shown.map((project) => `${project.title} (${stageLabel(project)})`).join(', ')
                    })}
                />
                {nearby !== null && nearbyProject && <NearbyProject project={nearbyProject} onSelect={() => onSelect(nearby)} />}
                {isHintVisible && !nearbyProject && (
                    <p class="pv-hint">
                        {t(device.hasTouch || window.innerWidth < NARROW_PX ? 'projects.walkHintShort' : 'projects.walkHint', {
                            name: firstName
                        })}
                    </p>
                )}
            </div>
        </>
    );
}
