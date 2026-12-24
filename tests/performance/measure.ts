// Misst, wie viel die Seite lädt und wie stark sie den Hauptthread beschäftigt.
//   npm run build && npm run measure
// Ohne Grafikkarte gemessen (Software-Rendering). Das ist der ungünstige Fall, etwa auf einem Firmenrechner über Fernzugriff.
import { chromium, type CDPSession, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { preview } from 'vite';
import type { TestApi } from '#presentation/app-shell/test-api.ts';
import { sampleActivity } from '../e2e/support/sample-activity.ts';

const MEASURE_MS = 4000;
const SCREEN = { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 };
const COMPRESSED_FILES = /\.(jpg|png|woff2)$/;
/** Höchstwerte; darüber endet das Skript mit einem Fehler. */
const LIMITS = { requests: 25, kilobytes: 280 };

interface Scenario {
    name: string;
    /** Höchste Auslastung des Hauptthreads in Prozent */
    limit: number;
    settleMs?: number;
    prepare?: (app: TestApi) => void;
    /** Knöpfe, die danach nacheinander gedrückt werden */
    clicks?: string[];
}
const SCENARIOS: Scenario[] = [
    { name: 'Startbildschirm', limit: 25 },
    { name: 'Welt, Figur steht', limit: 30, settleMs: 6000, prepare: (app) => app.start() },
    { name: 'Welt, Figur läuft', limit: 45, prepare: (app) => app.walkTo('lake') },
    { name: 'Dialog offen (Tech-Lab)', limit: 12, prepare: (app) => app.openStation('lab', true) },
    {
        name: 'Projekt-Viertel',
        limit: 40,
        prepare: (app) => {
            app.close('station');
            app.openStation('projects', true);
        }
    },
    {
        name: 'Weltkarte',
        limit: 12,
        settleMs: 7500,
        prepare: (app) => {
            app.close('station');
            app.openStation('arrival', true);
        }
    },
    {
        name: 'Minispiel läuft',
        limit: 45,
        settleMs: 2500,
        prepare: (app) => {
            app.close('station');
            app.openStation('career');
        },
        clicks: ['.game-card .btn', '.arc-go']
    }
];

const toKilobytes = (bytes: number): number => Math.round(bytes / 1024);

/** Zählt mit, was bis zum fertigen Startbildschirm geladen wird; Texte so groß wie mit gzip übertragen. */
function trackRequests(page: Page): { count: number; bytes: number } {
    const total = { count: 0, bytes: 0 };
    page.on('response', async (response) => {
        const body = await response.body().catch(() => Buffer.alloc(0));
        total.count++;
        total.bytes += COMPRESSED_FILES.test(new URL(response.url()).pathname) ? body.length : gzipSync(body).length;
    });
    return total;
}

async function busySeconds(session: CDPSession): Promise<number> {
    const { metrics } = await session.send('Performance.getMetrics');
    return metrics.find(({ name }) => name === 'TaskDuration')?.value ?? 0;
}

async function measure(
    page: Page,
    session: CDPSession,
    { name, limit, settleMs = 1000, prepare, clicks = [] }: Scenario
): Promise<boolean> {
    if (prepare) await page.evaluate(`(${prepare.toString()})(window.cvApp)`);
    for (const selector of clicks) await page.locator(selector).dispatchEvent('click');
    await page.waitForTimeout(settleMs);
    const before = await busySeconds(session);
    const framesBefore = await page.evaluate(() => window.cvApp?.frameCount() ?? 0);
    await page.waitForTimeout(MEASURE_MS);
    const load = Math.round((((await busySeconds(session)) - before) / (MEASURE_MS / 1000)) * 100);
    const frames = Math.round(((await page.evaluate(() => window.cvApp?.frameCount() ?? 0)) - framesBefore) / (MEASURE_MS / 1000));
    console.log(
        `${load <= limit ? '✓' : '✗'} ${name.padEnd(26)} Hauptthread ${String(load).padStart(3)} % (höchstens ${limit} %) · Welt ${frames} Bilder/s`
    );
    return load <= limit;
}

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const url = server.resolvedUrls?.local[0];
if (!url) throw new Error('Der Vorschau-Server liefert keine Adresse');
const browser = await chromium.launch({ args: ['--disable-gpu'] });
const page = await browser.newPage(SCREEN);
await page.route('**/api/v1/activity.json', (route) => route.fulfill({ json: sampleActivity() }));
const session = await page.context().newCDPSession(page);
await session.send('Performance.enable');

const loaded = trackRequests(page);
await page.goto(`${url}?lang=de&theme=light`, { waitUntil: 'networkidle' });
const isLight = loaded.count <= LIMITS.requests && toKilobytes(loaded.bytes) <= LIMITS.kilobytes;
console.log(
    `${isLight ? '✓' : '✗'} Laden: ${loaded.count} Anfragen, ${toKilobytes(loaded.bytes)} KB (höchstens ${LIMITS.requests} und ${LIMITS.kilobytes} KB)`
);

const results = [isLight];
for (const scenario of SCENARIOS) results.push(await measure(page, session, scenario));
await browser.close();
await server.close();
process.exit(results.every(Boolean) ? 0 : 1);
