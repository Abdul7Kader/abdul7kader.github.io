// Spielstand eines Besuchs. Lebt nur im Arbeitsspeicher – jedes Neuladen beginnt von vorn.
import type { ChapterId, ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { allDiscovered, gameRecord, improveRecord, isExplorable, type GameRecord, type Progress } from '#domain/progress/progress.ts';
import { createStore, type ReadableStore } from './store.ts';

const MAX_COMPANY_LENGTH = 40;
const cleanCompany = (name: string): string => name.trim().slice(0, MAX_COMPANY_LENGTH);

export interface ProgressService extends ReadableStore<Progress> {
    start: () => void;
    setCompany: (name: string) => void;
    answer: (chapter: ExplorableChapterId, choice: number, right: boolean) => void;
    recordGame: (chapter: ExplorableChapterId, score: number, stars: number) => GameRecord;
    collectSkills: (names: readonly string[]) => void;
    /** Meldet zurück, ob damit gerade das letzte Kapitel vor dem Finale entdeckt wurde. */
    visit: (chapter: ChapterId) => { completedAll: boolean };
}

export function createProgressService(company: string): ProgressService {
    const store = createStore<Progress>({
        started: false,
        visited: new Set(),
        answers: {},
        records: {},
        collectedSkills: [],
        company: cleanCompany(company)
    });
    const patch = (change: Partial<Progress>) => store.update((progress) => ({ ...progress, ...change }));
    return {
        get: store.get,
        subscribe: store.subscribe,
        start: () => patch({ started: true }),
        setCompany: (name) => patch({ company: cleanCompany(name) }),
        answer: (chapter, choice, right) => patch({ answers: { ...store.get().answers, [chapter]: { choice, right } } }),
        collectSkills: (names) => patch({ collectedSkills: [...names] }),
        recordGame(chapter, score, stars) {
            const { records } = store.get();
            const record = improveRecord(gameRecord(store.get(), chapter), score, stars);
            patch({ records: { ...records, [chapter]: record } });
            return record;
        },
        visit(chapter) {
            const before = store.get();
            if (before.visited.has(chapter)) return { completedAll: false };
            patch({ visited: new Set([...before.visited, chapter]) });
            return { completedAll: isExplorable(chapter) && allDiscovered(store.get()) };
        }
    };
}
