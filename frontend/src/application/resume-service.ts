import type { Resume } from '#shared/contracts/resume.ts';
import type { Language } from '#shared/languages.ts';
import { buildProfile, type Profile } from '#domain/resume/profile.ts';
import type { ResumeRepository } from './ports.ts';

export interface ResumeView {
    resume: Resume;
    profile: Profile;
}

export interface ResumeService {
    prepare: (language: Language) => Promise<void>;
    /** Lebenslauf in einer Sprache, die mit prepare() geladen wurde */
    get: (language: Language) => ResumeView;
}

export function createResumeService(repository: ResumeRepository): ResumeService {
    const views = new Map<Language, ResumeView>();
    return {
        async prepare(language) {
            if (views.has(language)) return;
            const resume = await repository.load(language);
            views.set(language, { resume, profile: buildProfile(resume) });
        },
        get(language) {
            const view = views.get(language);
            if (!view) throw new Error(`Lebenslauf „${language}“ wurde noch nicht geladen`);
            return view;
        }
    };
}
