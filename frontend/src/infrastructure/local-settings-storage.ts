import type { Settings, SettingsStorage } from '#application/ports.ts';

const PREFIX = 'cvworld:';
/** Schlüssel im Browser. Sprache und Farbmodus liest auch public/preferences.js, bevor die Seite erscheint. */
const KEYS: Record<keyof Settings, string> = { language: 'lang', theme: 'theme', sound: 'sfx', music: 'music' };

export function createLocalSettingsStorage(): SettingsStorage {
    return {
        load<K extends keyof Settings>(key: K) {
            try {
                const saved = localStorage.getItem(PREFIX + KEYS[key]);
                return saved === null ? undefined : (JSON.parse(saved) as Settings[K]);
            } catch {
                return undefined; // privater Modus
            }
        },
        save(key, value) {
            try {
                localStorage.setItem(PREFIX + KEYS[key], JSON.stringify(value));
            } catch {
                /* privater Modus: Einstellung gilt nur für diesen Besuch */
            }
        }
    };
}
