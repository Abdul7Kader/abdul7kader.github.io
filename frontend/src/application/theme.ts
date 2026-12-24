import { createStore, type ReadableStore } from './store.ts';
import type { SettingsStorage, Theme } from './ports.ts';

export const THEMES: readonly Theme[] = ['light', 'dark'];
const isTheme = (value: unknown): value is Theme => THEMES.includes(value as Theme);

export interface ThemeService extends ReadableStore<Theme> {
    choose: (theme: Theme) => void;
    toggle: () => void;
}

/** Systemeinstellung des Geräts, die sich während des Besuchs ändern kann */
export type SystemTheme = ReadableStore<Theme>;

/** Es gilt die eigene Wahl; ohne Wahl folgt die Seite dem System. */
export function createThemeService(requested: string, storage: SettingsStorage, system: SystemTheme): ThemeService {
    let chosen = [requested, storage.load('theme')].find(isTheme);
    const store = createStore<Theme>(chosen ?? system.get());
    system.subscribe((theme) => {
        if (!chosen) store.set(theme);
    });
    const choose = (theme: Theme) => {
        chosen = theme;
        storage.save('theme', theme);
        store.set(theme);
    };
    return { get: store.get, subscribe: store.subscribe, choose, toggle: () => choose(store.get() === 'dark' ? 'light' : 'dark') };
}
