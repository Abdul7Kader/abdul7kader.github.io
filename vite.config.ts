import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = resolve(import.meta.dirname, 'frontend');
const page = (path: string): string => resolve(root, path);

export default defineConfig({
    root,
    base: './', // läuft unter jeder Adresse, auch in einem Unterordner
    build: {
        outDir: resolve(import.meta.dirname, 'dist'),
        emptyOutDir: true,
        target: 'es2022',
        rolldownOptions: {
            input: {
                main: page('index.html'),
                links: page('links/index.html'),
                privacy: page('datenschutz.html'),
                admin: page('admin.html')
            }
        }
    },
    oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
    server: { port: 5173 },
    preview: { port: 4173 }
});
