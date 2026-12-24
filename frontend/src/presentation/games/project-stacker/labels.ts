import type { GameContent } from '../engine/game.ts';

/** Projekt, Skill oder Eigenschaft */
export type LabelKind = 'p' | 's' | 'e';
export interface Label {
    kind: LabelKind;
    text: string;
}

/** Kurz halten: Eine Partie dauert rund eine halbe Minute. */
const MAX_SKILLS = 4;
const MAX_TRAITS = 4;
const PREFERRED_SKILLS = ['Java', 'SQL', 'JavaScript', 'React', 'Node.js', 'Claude Code', 'Git', 'Jira'];

const labelsOf = (kind: LabelKind, texts: readonly string[]): Label[] => texts.map((text) => ({ kind, text }));

/** Lange Begriffe zuerst, denn die unteren Blöcke sind breiter. */
export function chooseLabels({ projects, skills, traits }: GameContent): Label[] {
    const known = PREFERRED_SKILLS.filter((skill) => skills.includes(skill));
    const orderedSkills = [...known, ...skills.filter((skill) => !known.includes(skill))];
    return [
        ...labelsOf('p', projects),
        ...labelsOf('s', orderedSkills.slice(0, MAX_SKILLS)),
        ...labelsOf('e', traits.slice(0, MAX_TRAITS))
    ].toSorted((a, b) => b.text.length - a.text.length);
}
