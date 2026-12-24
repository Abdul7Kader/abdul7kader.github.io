// Angaben des Browsers: Gerät, Adresszeile, Systemfarben.
import { createStore } from '#application/store.ts';
import type { Device, Theme } from '#application/ports.ts';
import type { SystemTheme } from '#application/theme.ts';

const MAX_PARAMETER_LENGTH = 40;

export function readDevice(): Device {
    return {
        hasTouch: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
        prefersReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        // Safari und Firefox kennen navigator.vibrate nicht.
        vibrate: (milliseconds) => {
            if ('vibrate' in navigator) navigator.vibrate(milliseconds);
        }
    };
}

/** Wert aus der Adresszeile (?firma=…), gekürzt; '' wenn keiner da ist */
export function readParameter(...names: string[]): string {
    const parameters = new URLSearchParams(location.search);
    const value = names.map((name) => parameters.get(name)).find(Boolean) ?? '';
    return value.trim().slice(0, MAX_PARAMETER_LENGTH);
}

export function createSystemTheme(): SystemTheme {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const read = (): Theme => (query.matches ? 'dark' : 'light');
    const store = createStore(read());
    query.addEventListener('change', () => store.set(read()));
    return store;
}
