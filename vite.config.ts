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
            },
            // Kleine gemeinsame Module zusammenfassen: Viele Mini-Dateien kosten mehr Anfragen, als sie sparen.
            output: {
                codeSplitting: {
                    groups: [
                        { name: 'preact', test: /node_modules[\\/](preact|@preact)/, priority: 2 },
                        {
                            name: 'shared',
                            test: /[\\/](shared|frontend[\\/]src)[\\/]/,
                            minShareCount: 3,
                            maxModuleSize: 12_000,
                            priority: 1
                        }
                    ]
                }
            }
        }
    },
    oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
    server: { port: 5173 },
    preview: { port: 4173 }
});
