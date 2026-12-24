import path from 'node:path';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../../..');

export const DATABASE_DIR = path.join(PROJECT_ROOT, 'database');
/** Vite liefert alles aus public/ unverändert aus – die API liegt dadurch neben der Seite. */
export const API_OUTPUT_DIR = path.join(PROJECT_ROOT, 'frontend/public');
