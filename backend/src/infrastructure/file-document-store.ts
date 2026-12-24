import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DocumentStore } from '../application/ports.ts';

/** JSON-Dokumente als Dateien unterhalb eines Ordners. indent = 0 schreibt kompakt (für die Auslieferung). */
export function createFileDocumentStore(root: string, { indent = 0 } = {}): DocumentStore {
    return {
        async read(relativePath) {
            return JSON.parse(await readFile(path.join(root, relativePath), 'utf8')) as unknown;
        },
        async write(relativePath, document) {
            const file = path.join(root, relativePath);
            await mkdir(path.dirname(file), { recursive: true });
            await writeFile(file, `${JSON.stringify(document, null, indent)}\n`);
        }
    };
}
