// Regeln, die über den Aufbau eines einzelnen Dokuments hinausgehen: Beide Sprachen müssen dasselbe erzählen.
import type { Resume } from '#shared/contracts/resume.ts';

const COMPARED_LISTS = [
    'strengths',
    'aiSkills',
    'facts',
    'hobbies',
    'volunteer',
    'education',
    'skills',
    'languages',
    'experience',
    'projects',
    'links'
] as const;

/** Abweichungen zwischen Grundsprache und Übersetzung als lesbare Meldungen (leer = alles in Ordnung) */
export function findTranslationGaps(base: Resume, translation: Resume): string[] {
    const gaps: string[] = [];
    for (const list of COMPARED_LISTS) {
        if (base[list].length !== translation[list].length)
            gaps.push(`${list}: ${base[list].length} Einträge, in der Übersetzung ${translation[list].length}`);
    }
    if (base.travels.visited.length !== translation.travels.visited.length) gaps.push('travels.visited: unterschiedlich viele Länder');
    base.projects.forEach((project, index) => {
        if (project.progress !== translation.projects[index]?.progress)
            gaps.push(`projects[${index}].progress: unterschiedlicher Baufortschritt`);
    });
    for (const [id, chapter] of Object.entries(base.stations)) {
        const other = translation.stations[id as keyof Resume['stations']];
        if ('ask' in chapter && 'ask' in other && chapter.ask?.right !== other.ask?.right)
            gaps.push(`stations.${id}.ask.right: unterschiedliche richtige Antwort`);
    }
    return gaps;
}
