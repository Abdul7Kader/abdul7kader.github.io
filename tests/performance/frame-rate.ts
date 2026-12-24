// Zeigt, wie flüssig die Minispiele in einem Browser laufen.
//   npm run build && npm run frame-rate
//   BROWSER=webkit npm run frame-rate      anderer Browser: chromium, firefox, webkit
// Ohne Grenzwert: Die Zahlen hängen vom Rechner ab. „Leere Seite“ sagt, was er in diesem Browser höchstens schafft.
import { chromium, firefox, webkit, type Page } from '@playwright/test';
import { preview } from 'vite';
import { EXPLORABLE_CHAPTERS } from '#shared/contracts/chapters.ts';
import { sampleActivity } from '../e2e/support/sample-activity.ts';

const BROWSERS = { chromium, firefox, webkit };
const MEASURE_MS = 3000;
/** Bis das Spiel nach dem Countdown läuft */
const SETTLE_MS = 3000;
const SCREEN = { viewport: { width: 1366, height: 860 } };

/** Zählt die Bilder, die der Browser in der Messzeit zeichnet. */
const framesPerSecond = (page: Page): Promise<number> =>
    page.evaluate(
        (duration) =>
            new Promise<number>((resolve) => {
                const start = performance.now();
                let frames = 0;
                const count = (): void => {
                    const elapsed = performance.now() - start;
                    if (elapsed >= duration) {
                        resolve(Math.round((frames / elapsed) * 1000));
                        return;
                    }
                    frames++;
                    requestAnimationFrame(count);
                };
                requestAnimationFrame(count);
            }),
        MEASURE_MS
    );

function report(name: string, frames: number): void {
    console.log(`${name.padEnd(14)} ${String(frames).padStart(3)} Bilder/s`);
}

const browserName = (Object.keys(BROWSERS) as (keyof typeof BROWSERS)[]).find((name) => name === process.env.BROWSER) ?? 'chromium';
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const url = server.resolvedUrls?.local[0];
if (!url) throw new Error('Der Vorschau-Server liefert keine Adresse');
const browser = await BROWSERS[browserName].launch();

console.log(`Browser: ${browserName}`);
const page = await browser.newPage(SCREEN);
await page.route('**/api/v1/activity.json', (route) => route.fulfill({ json: sampleActivity() }));
report('Leere Seite', await framesPerSecond(page));
for (const chapter of EXPLORABLE_CHAPTERS) {
    await page.goto(`${url}?lang=de&theme=light`);
    await page.waitForFunction(() => window.cvApp !== undefined);
    await page.evaluate((id) => {
        window.cvApp?.start();
        window.cvApp?.openStation(id);
    }, chapter);
    for (const selector of ['.game-card .btn', '.arc-go']) await page.locator(selector).dispatchEvent('click');
    await page.locator('.arc-ov').waitFor({ state: 'hidden' });
    await page.waitForTimeout(SETTLE_MS);
    report(chapter, await framesPerSecond(page));
}
await browser.close();
await server.close();
