// Welche Dialoge offen sind. Der zuletzt geöffnete liegt oben; Esc schließt nur ihn.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import { createStore, type ReadableStore } from './store.ts';

type NoParams = Record<string, never>;

export interface DialogParams {
    station: { chapter: ChapterId; showFacts?: boolean };
    journey: NoParams;
    palette: NoParams;
    contact: { question?: string };
    cv: { returnTo: 'start' | 'world'; savePdf?: boolean };
    backstage: NoParams;
}
export type DialogId = keyof DialogParams;

export interface OpenDialog<K extends DialogId = DialogId> {
    id: K;
    params: DialogParams[K];
    /** steigt mit jedem Öffnen */ opening: number;
}

export interface DialogService extends ReadableStore<readonly OpenDialog[]> {
    open: <K extends DialogId>(id: K, params: DialogParams[K]) => void;
    close: (id: DialogId) => void;
    top: () => DialogId | undefined;
    isOpen: (id: DialogId) => boolean;
    find: <K extends DialogId>(id: K) => OpenDialog<K> | undefined;
}

export function createDialogService(): DialogService {
    const store = createStore<readonly OpenDialog[]>([]);
    let openings = 0;
    return {
        get: store.get,
        subscribe: store.subscribe,
        open(id, params) {
            const dialog: OpenDialog = { id, params, opening: ++openings };
            store.update((dialogs) => [...dialogs.filter((other) => other.id !== id), dialog]);
        },
        close: (id) => {
            if (store.get().some((dialog) => dialog.id === id)) store.update((dialogs) => dialogs.filter((dialog) => dialog.id !== id));
        },
        top: () => store.get().at(-1)?.id,
        isOpen: (id) => store.get().some((dialog) => dialog.id === id),
        find: <K extends DialogId>(id: K) => store.get().find((dialog) => dialog.id === id) as OpenDialog<K> | undefined
    };
}
