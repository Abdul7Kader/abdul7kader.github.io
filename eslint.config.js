// Regeln für den gesamten Code. Formatierung übernimmt Prettier, die Schichtgrenzen prüft tests/unit/architecture.test.ts.
import js from '@eslint/js';
import globals from 'globals';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
    globalIgnores(['dist/', 'frontend/public/leonai-explains/', 'frontend/public/api/', 'test-results/', 'docs/archiv/']),
    js.configs.recommended,
    {
        files: ['**/*.{ts,tsx}'],
        extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
        languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
        rules: {
            eqeqeq: 'error',
            // Funktionen in Schnittstellen als Eigenschaft: So lassen sie sich gefahrlos weiterreichen.
            '@typescript-eslint/method-signature-style': 'error',
            'no-console': 'error',
            '@typescript-eslint/consistent-type-imports': 'error',
            // Zahlen in Texten sind harmlos.
            '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
            // Kurze Pfeilfunktionen wie `() => close()` bleiben lesbar.
            '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
            // Asynchrone Ereignis-Handler in JSX sind üblich.
            '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
            '@typescript-eslint/no-non-null-assertion': 'error'
        }
    },
    {
        // Kommandozeile und Werkzeuge melden sich über die Konsole.
        files: ['backend/src/cli/**', 'tools/**', 'tests/performance/**'],
        rules: { 'no-console': 'off' }
    },
    { files: ['frontend/**/*.js'], languageOptions: { globals: globals.browser } },
    { files: ['tools/**/*.js'], languageOptions: { globals: globals.node } }
);
