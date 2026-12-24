// Kleiner beobachtbarer Zustand. Unabhängig von Preact, damit auch Spielwelt und Tests ihn nutzen können.

export type Unsubscribe = () => void;

export interface ReadableStore<T> {
    get: () => T;
    /** listener wird nach jeder Änderung aufgerufen */
    subscribe: (listener: (value: T) => void) => Unsubscribe;
}

export interface Store<T> extends ReadableStore<T> {
    set: (next: T) => void;
    update: (change: (current: T) => T) => void;
}

export function createStore<T>(initial: T): Store<T> {
    let value = initial;
    const listeners = new Set<(value: T) => void>();
    const store: Store<T> = {
        get: () => value,
        set(next) {
            if (Object.is(next, value)) return;
            value = next;
            for (const listener of [...listeners]) listener(value);
        },
        update: (change) => store.set(change(value)),
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        }
    };
    return store;
}
