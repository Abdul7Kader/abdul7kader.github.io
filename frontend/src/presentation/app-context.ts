// Zugang der Komponenten zu Diensten, Spielwelt und Ablauf. Alles kommt von außen herein – keine Komponente erzeugt sich etwas selbst.
import { createContext } from 'preact';
import { useContext, useLayoutEffect, useState } from 'preact/hooks';
import type { Progress } from '#domain/progress/progress.ts';
import type { I18nState } from '#application/i18n/i18n.ts';
import type { ResumeView } from '#application/resume-service.ts';
import type { Services } from '#application/services.ts';
import type { ReadableStore } from '#application/store.ts';
import type { GameFlow } from './game-flow.ts';
import type { World } from './world/world.ts';

export interface App {
    services: Services;
    world: World;
    flow: GameFlow;
}

export const AppContext = createContext<App | null>(null);

export function useApp(): App {
    const app = useContext(AppContext);
    if (!app) throw new Error('Komponente außerhalb von AppContext');
    return app;
}

/** Wert eines Stores; die Komponente zeichnet sich nach jeder Änderung neu. */
export function useStore<T>(store: ReadableStore<T>): T {
    const [value, setValue] = useState(() => store.get());
    useLayoutEffect(() => {
        setValue(() => store.get());
        return store.subscribe((next) => setValue(() => next));
    }, [store]);
    return value;
}

export const useI18n = (): I18nState => useStore(useApp().services.i18n);
export const useProgress = (): Progress => useStore(useApp().services.progress);

/** Lebenslauf in der aktuellen Sprache */
export const useResume = (): ResumeView => useApp().services.resume.get(useI18n().language);
