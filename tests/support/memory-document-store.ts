import type { DocumentStore } from '#backend/application/ports.ts';

/** Datenbank im Arbeitsspeicher */
export function createMemoryStore(initial: Record<string, unknown> = {}): DocumentStore & { documents: Map<string, unknown> } {
    const documents = new Map(Object.entries(initial));
    return {
        documents,
        read: (path) => (documents.has(path) ? Promise.resolve(documents.get(path)) : Promise.reject(new Error(`${path} fehlt`))),
        write(path, document) {
            documents.set(path, document);
            return Promise.resolve();
        }
    };
}
