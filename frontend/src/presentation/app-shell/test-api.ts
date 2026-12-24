// Kleine Fernbedienung in der Browser-Konsole. Die End-to-End-Tests bringen die Seite damit schnell in jeden Zustand.
import { CHAPTERS, FINALE, type ChapterId } from '#shared/contracts/chapters.ts';
import type { Language } from '#shared/languages.ts';
import { allDiscovered, isLocked } from '#domain/progress/progress.ts';
import type { DialogId } from '#application/dialogs.ts';
import type { Theme } from '#application/ports.ts';
import type { App } from '../app-context.ts';

export function createTestApi({ flow, services: { i18n, progress, theme }, world }: App) {
    return {
        start: flow.start,
        openStation: (chapter: ChapterId, showFacts = false) => flow.openStation(chapter, { showFacts }),
        open: (dialog: Exclude<DialogId, 'station' | 'cv'>) => flow.open(dialog, {}),
        openCv: (returnTo: 'start' | 'world' = 'world') => flow.open('cv', { returnTo }),
        close: (dialog: DialogId) => flow.close(dialog),
        walkTo: flow.walkTo,
        finishGame: flow.finishGame,
        celebrate: world.celebrate,
        setLanguage: (language: Language) => i18n.setLanguage(language),
        language: () => i18n.get().language,
        setTheme: (mode: Theme) => theme.choose(mode),
        theme: () => theme.get(),
        chapters: () => [...CHAPTERS],
        state: () => ({
            visited: progress.get().visited.size,
            all: allDiscovered(progress.get()),
            locked: isLocked(progress.get(), FINALE)
        }),
        frameCount: world.getFrameCount
    };
}
export type TestApi = ReturnType<typeof createTestApi>;

declare global {
    interface Window {
        cvApp?: TestApi;
    }
}
