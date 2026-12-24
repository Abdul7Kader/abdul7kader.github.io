import { describe, expect, it } from 'vitest';
import { byRecency, monthIndex, monthsSince } from '#domain/resume/period.ts';
import { buildProfile } from '#domain/resume/profile.ts';
import type { Resume } from '#shared/contracts/resume.ts';
import { loadResume } from '../../support/resume.ts';

const resume = loadResume('de');
const developing = (start: string): Resume => ({
    ...resume,
    experience: resume.experience.slice(0, 1).map((job) => ({ ...job, development: true, period: { start, end: null } }))
});

describe('Zeiträume', () => {
    it('rechnen ein Jahr ohne Monat ab Januar', () => {
        expect(monthIndex('2026')).toBe(monthIndex('2026-01'));
        expect(monthsSince('2025-11', new Date(2026, 1, 1))).toBe(3);
    });
    it('sortieren Laufendes vor Beendetem, dann das Neueste zuerst', () => {
        const periods = [
            { start: '2019', end: '2020' },
            { start: '2017', end: null },
            { start: '2021', end: '2022' }
        ].map((period) => ({ period }));
        expect(periods.toSorted(byRecency).map(({ period }) => period.start)).toEqual(['2017', '2021', '2019']);
    });
});

describe('Profil', () => {
    it('zählt Länder und Kenntnisse ohne Doppelungen', () => {
        const { countries, skillNames } = buildProfile({
            ...resume,
            travels: { home: ['Syrien'], visited: ['Spanien', 'Spanien', 'Syrien'] }
        } as Resume);
        expect(countries).toEqual(['Syrien', 'Spanien']);
        expect(new Set(skillNames).size).toBe(skillNames.length);
    });
    it('stellt die Anstellung vor die eigene Firma', () => {
        const { primaryRole, founderRole } = buildProfile(resume);
        expect(primaryRole?.founder).toBeFalsy();
        expect(founderRole?.founder).toBe(true);
    });
    it('nennt Entwicklererfahrung in Monaten, ab einem Jahr in vollen Jahren', () => {
        const now = new Date(2026, 5, 1);
        expect(buildProfile(developing('2026-02'), now).developerExperience).toEqual({ unit: 'months', amount: 4 });
        expect(buildProfile(developing('2023-11'), now).developerExperience).toEqual({ unit: 'years', amount: 2 });
    });
});
