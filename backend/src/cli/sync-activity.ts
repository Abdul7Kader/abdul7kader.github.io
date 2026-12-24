// Holt die GitHub-Zahlen und legt sie in der Datenbank ab. Läuft täglich vor der Veröffentlichung.
//   GH_TOKEN=… npm run activity:sync -- [login]
import { syncActivity } from '../application/sync-activity.ts';
import { createFileDocumentStore } from '../infrastructure/file-document-store.ts';
import { createGithubGateway } from '../infrastructure/github-graphql-gateway.ts';
import { DATABASE_DIR } from './paths.ts';

const DEFAULT_LOGIN = 'Abdul7Kader';

const token = process.env.GH_TOKEN;
if (!token) {
    console.error('GH_TOKEN fehlt (siehe README, Abschnitt „GitHub-Zahlen“).');
    process.exit(1);
}

await syncActivity(process.argv[2] ?? DEFAULT_LOGIN, {
    github: createGithubGateway(token),
    database: createFileDocumentStore(DATABASE_DIR),
    logger: console
});
