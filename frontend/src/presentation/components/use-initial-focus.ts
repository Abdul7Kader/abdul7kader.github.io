import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Setzt den Fokus, sobald das Element auf der Seite steht. Bewusst noch vor dem ersten Zeichnen (useLayoutEffect):
 * Käme er später, risse er den Cursor weg, während jemand schon tippt.
 */
export function useInitialFocus<T extends HTMLElement>(isWanted = true): RefObject<T | null> {
    const element = useRef<T>(null);
    useLayoutEffect(() => {
        if (isWanted) element.current?.focus({ preventScroll: true });
    }, []);
    return element;
}
