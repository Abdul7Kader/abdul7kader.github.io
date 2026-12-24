// Prüft alle Daten und erzeugt die API-Dateien.
//   npm run api:build    prüfen und schreiben
//   npm run api:check    nur prüfen
import { buildApi, InvalidDataError, publishApi } from '../application/publish-api.ts';
import { createFileDocumentStore } from '../infrastructure/file-document-store.ts';
import { API_OUTPUT_DIR, DATABASE_DIR } from './paths.ts';

const database = createFileDocumentStore(DATABASE_DIR);
const checkOnly = process.argv.includes('--check');

try {
    const count = checkOnly
        ? (await buildApi(database)).length
        : await publishApi(database, createFileDocumentStore(API_OUTPUT_DIR));
    console.log(`API: ${count} Dokumente geprüft${checkOnly ? '' : ' und geschrieben'}`);
} catch (error) {
    if (!(error instanceof InvalidDataError)) throw error;
    console.error(error.message);
    process.exitCode = 1;
}
