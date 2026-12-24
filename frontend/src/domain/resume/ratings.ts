import type { LanguageLevel, Project } from '#shared/contracts/resume.ts';

/** Sprachniveau als Balkenlänge in Prozent */
export const LANGUAGE_LEVEL_PERCENT: Record<LanguageLevel, number> = { native: 100, C2: 95, C1: 86, B2: 72, B1: 58, A2: 38, A1: 22 };

export type ProjectStage = 'done' | 'build' | 'base';

const COMPLETE_PERCENT = 100;
/** Darunter steht erst das Fundament. */
const FOUNDATION_PERCENT = 10;

export function stageOf(progress: number): ProjectStage {
    if (progress >= COMPLETE_PERCENT) return 'done';
    return progress < FOUNDATION_PERCENT ? 'base' : 'build';
}

export const projectStage = (project: Project): ProjectStage => stageOf(project.progress);
