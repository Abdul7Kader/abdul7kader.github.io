// Setzt Farbmodus und Sprache, bevor die Seite zum ersten Mal gezeichnet wird – so blitzt im Dunkelmodus nichts Helles auf.
// Klassisches Skript für den <head>: Es muss vor allem anderen laufen und wird deshalb nicht gebündelt.
(() => {
    const STORAGE_PREFIX = 'cvworld:'; // wie in src/infrastructure/local-settings-storage.ts
    const parameters = new URLSearchParams(location.search);

    const savedValue = (key) => {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_PREFIX + key));
        } catch {
            return null; // privater Modus
        }
    };
    /** Reihenfolge: Adresszeile, eigene Wahl, Einstellung des Geräts */
    const choose = (key, allowed, fallback) =>
        [parameters.get(key), savedValue(key), fallback].find((value) => allowed.includes(value)) ?? allowed[0];

    const systemTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const { documentElement } = document;
    documentElement.dataset.theme = choose('theme', ['light', 'dark'], systemTheme);
    documentElement.lang = choose('lang', ['de', 'en'], navigator.language.slice(0, 2).toLowerCase());
})();
