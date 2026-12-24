// Was sich aus dem Lebenslauf ableiten lässt. So bleibt jede Zahl auf der Seite von selbst aktuell.
import type { Education, Experience, Resume, Skill, SpokenLanguage } from '#shared/contracts/resume.ts';
import { byRecency, isCurrent, monthsSince } from './period.ts';

const MONTHS_PER_YEAR = 12;

export interface Profile {
    /** Heimat- und Reiseländer */
    countries: string[];
    /** nur Reiseziele */
    visitedCountries: string[];
    languages: SpokenLanguage[];
    skills: Skill[];
    /** alle Kenntnisse einzeln, ohne Doppelungen */
    skillNames: string[];
    /** Kenntnisse, die mit „sehr gut“ angegeben sind */
    strongestSkills: string[];
    /** neueste zuerst */
    experience: Experience[];
    education: Education[];
    /** ohne Sprachkurse */
    academicEducation: Education[];
    /** aktuelle Anstellung – vor der eigenen Firma, weil Personalverantwortliche zuerst danach suchen */
    primaryRole: Experience | undefined;
    founderRole: Experience | undefined;
    /** Entwicklererfahrung: volle Jahre, im ersten Jahr Monate */
    developerExperience: { unit: 'years' | 'months'; amount: number } | null;
}

function measureDeveloperExperience(experience: readonly Experience[], now: Date): Profile['developerExperience'] {
    const months = experience.filter((job) => job.development).map((job) => monthsSince(job.period.start, now));
    if (!months.length) return null;
    const longest = Math.max(...months);
    return longest >= MONTHS_PER_YEAR
        ? { unit: 'years', amount: Math.floor(longest / MONTHS_PER_YEAR) }
        : { unit: 'months', amount: Math.max(1, longest) };
}

export function buildProfile(resume: Resume, now = new Date()): Profile {
    const experience = resume.experience.toSorted(byRecency);
    const education = resume.education.toSorted(byRecency);
    const current = experience.filter((job) => isCurrent(job.period));
    const visitedCountries = [...new Set(resume.travels.visited)];
    return {
        countries: [...new Set([...resume.travels.home, ...visitedCountries])],
        visitedCountries,
        languages: resume.languages,
        skills: resume.skills,
        skillNames: [...new Set(resume.skills.flatMap((skill) => skill.items))],
        strongestSkills: resume.skills.flatMap((skill) => skill.strongest),
        experience,
        education,
        academicEducation: education.filter((entry) => !entry.languageCourse),
        primaryRole: current.find((job) => !job.founder) ?? current[0] ?? experience[0],
        founderRole: experience.find((job) => job.founder),
        developerExperience: measureDeveloperExperience(experience, now)
    };
}
