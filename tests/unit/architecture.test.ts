// Hält die Schichten auseinander: Jede Schicht darf nur kennen, was hier steht (siehe docs/ARCHITEKTUR.md).
import { readFileSync, globSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');

/** Ordner je Schicht und die Schichten, die sie benutzen darf */
const LAYERS: Record<string, { directory: string; mayUse: string[] }> = {
    shared: { directory: 'shared', mayUse: [] },
    'backend/domain': { directory: 'backend/src/domain', mayUse: ['shared'] },
    'backend/application': { directory: 'backend/src/application', mayUse: ['backend/domain', 'backend/documents', 'shared'] },
    'backend/infrastructure': { directory: 'backend/src/infrastructure', mayUse: ['backend/application', 'backend/domain', 'shared'] },
    'frontend/domain': { directory: 'frontend/src/domain', mayUse: ['shared'] },
    'frontend/application': { directory: 'frontend/src/application', mayUse: ['frontend/domain', 'shared'] },
    'frontend/infrastructure': { directory: 'frontend/src/infrastructure', mayUse: ['frontend/application', 'frontend/domain', 'shared'] },
    'frontend/presentation': { directory: 'frontend/src/presentation', mayUse: ['frontend/application', 'frontend/domain', 'shared'] }
};
const ALIASES: Record<string, string> = {
    '#shared/': 'shared/',
    '#backend/': 'backend/src/',
    '#domain/': 'frontend/src/domain/',
    '#application/': 'frontend/src/application/',
    '#infrastructure/': 'frontend/src/infrastructure/',
    '#presentation/': 'frontend/src/presentation/'
};
const IMPORT = /(?:from|import)\s*\(?\s*'([^']+)'/g;

/** Datei im Projekt, auf die ein Import zeigt; null für Pakete */
function resolveImport(file: string, target: string): string | null {
    if (target.startsWith('.')) return path.join(path.dirname(file), target);
    const alias = Object.keys(ALIASES).find((prefix) => target.startsWith(prefix));
    return alias ? target.replace(alias, ALIASES[alias] ?? '') : null;
}
function layerOf(file: string): string {
    const layer = Object.entries(LAYERS).find(([, { directory }]) => file.startsWith(`${directory}/`));
    return layer?.[0] ?? file.replace('/src/', '/').replace(/\.tsx?$/, '');
}
const importsOf = (file: string): string[] =>
    [...readFileSync(path.join(ROOT, file), 'utf8').matchAll(IMPORT)].map(([, target = '']) => target);

describe('Schichten', () => {
    for (const [layer, { directory, mayUse }] of Object.entries(LAYERS)) {
        it(`${layer} benutzt nur: ${mayUse.join(', ') || 'nichts'}`, () => {
            const files = globSync(`${directory}/**/*.{ts,tsx}`, { cwd: ROOT });
            expect(files.length).toBeGreaterThan(0);
            const violations = files.flatMap((file) =>
                importsOf(file)
                    .map((target) => resolveImport(file, target))
                    .filter((target) => target !== null)
                    .filter((target) => ![layer, ...mayUse].includes(layerOf(target)))
                    .map((target) => `${file} → ${target}`)
            );
            expect(violations).toEqual([]);
        });
    }

    it('die Fachlogik kennt weder Browser noch Oberfläche', () => {
        const browserUse = globSync('{shared,frontend/src/domain,backend/src/domain}/**/*.ts', { cwd: ROOT }).filter((file) =>
            /\b(document|window|navigator|localStorage)\.|from 'preact/.test(readFileSync(path.join(ROOT, file), 'utf8'))
        );
        expect(browserUse).toEqual([]);
    });
});
