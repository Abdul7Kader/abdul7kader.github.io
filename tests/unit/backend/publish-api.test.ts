import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApi, InvalidDataError, publishApi } from '#backend/application/publish-api.ts';
import { DOCUMENTS } from '#backend/documents.ts';
import type { DocumentStore } from '#backend/application/ports.ts';
import { createFileDocumentStore } from '#backend/infrastructure/file-document-store.ts';
import type { Resume } from '#shared/contracts/resume.ts';
import { createMemoryStore } from '../../support/memory-document-store.ts';
import { loadResume, readResumeDocument } from '../../support/resume.ts';

const database = createFileDocumentStore(path.resolve(import.meta.dirname, '../../../database'));
/** Echte Datenbank, in der ein Dokument ausgetauscht ist */
const withDocument = (replacedPath: string, document: unknown): DocumentStore => ({
    ...database,
    read: (requested) => (requested === replacedPath ? Promise.resolve(document) : database.read(requested))
});

describe('API veröffentlichen', () => {
    it('schreibt alle Dokumente unter ihren Adressen', async () => {
        const output = createMemoryStore();
        const count = await publishApi(database, output);
        expect(count).toBe(output.documents.size);
        expect([...output.documents.keys()].sort()).toEqual([
            'api/v1/activity.json',
            'api/v1/maps/europe.json',
            'api/v1/maps/world.json',
            'api/v1/resume/de.json',
            'api/v1/resume/en.json'
        ]);
    });
    it('liefert jede Sprache vollständig aus', async () => {
        const documents = new Map(await buildApi(database));
        expect(documents.get('api/v1/resume/en.json')).toEqual(loadResume('en'));
    });
    it('lehnt ein unvollständiges Dokument ab und nennt das Feld', async () => {
        const incomplete = { ...(readResumeDocument('de') as Partial<Resume>), firstName: undefined };
        const attempt = buildApi(withDocument(DOCUMENTS.resume('de'), incomplete));
        await expect(attempt).rejects.toThrow(InvalidDataError);
        await expect(attempt).rejects.toThrow('firstName');
    });
    it('lehnt eine Übersetzung ab, der ein Eintrag fehlt', async () => {
        const translation = readResumeDocument('en') as Partial<Resume>;
        const shortened = { ...translation, experience: loadResume('en').experience.slice(1) };
        await expect(buildApi(withDocument(DOCUMENTS.resume('en'), shortened))).rejects.toThrow('experience');
    });
});
