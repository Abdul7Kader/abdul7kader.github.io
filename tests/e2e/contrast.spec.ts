// Jeder Text ist lesbar (WCAG 2.1 AA), hell wie dunkel.
import { findLowContrast } from './support/contrast.ts';
import { expect, test, type Site } from './support/site.ts';

const SETTLE_MS = 400;
const DIALOGS = ['journey', 'palette', 'contact', 'backstage'] as const;

async function expectReadable({ page }: Site, view: string): Promise<void> {
    await page.waitForTimeout(SETTLE_MS);
    expect.soft(await page.evaluate(findLowContrast), view).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
    test.describe(`Kontrast ${theme}`, () => {
        // Das System steht absichtlich auf dem anderen Modus: So fallen Felder auf, die ihm statt der Seite folgen.
        test.use({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
        test.skip(({ isMobile }) => isMobile, 'Farben sind auf dem Handy dieselben');

        test('Startseite und Dialoge', async ({ site }) => {
            await site.open({ theme });
            await expectReadable(site, 'Startseite');
            await site.call('start');
            for (const dialog of DIALOGS) {
                await site.call('open', dialog);
                await expect(site.dialog(dialog)).toBeVisible();
                await expectReadable(site, dialog);
                await site.call('close', dialog);
            }
            await site.call('openCv');
            await expect(site.page.locator('#cv')).toBeVisible();
            await expectReadable(site, 'Lebenslauf');
        });

        test('Fragen und Auflösungen', async ({ site }) => {
            await site.open({ theme });
            await site.call('start');
            for (const [index, chapter] of (await site.explorableChapters()).entries()) {
                await site.openStation(chapter);
                await expectReadable(site, `Frage ${chapter}`);
                const answers = site.station.locator('.quiz-opts button');
                await answers.nth(index % (await answers.count())).click();
                await expectReadable(site, `Auflösung ${chapter}`);
                await site.closeStation();
            }
        });

        test('Fakten und Finale', async ({ site }) => {
            await site.open({ theme });
            await site.call('start');
            for (const chapter of await site.explorableChapters()) {
                await site.openStation(chapter, true);
                await expectReadable(site, `Fakten ${chapter}`);
                await site.closeStation();
            }
            await site.openStation('finale');
            await expectReadable(site, 'Finale');
        });

        test('Minispiel', async ({ site }) => {
            await site.open({ theme });
            await site.call('start');
            await site.openStation('career');
            await site.station.locator('.game-card .btn').click();
            await expect(site.station.locator('.arc-go')).toBeVisible();
            await expectReadable(site, 'Startkarte');
            await site.station.locator('.arc-go').click();
            await expect(site.station.locator('.arc-ov')).toBeHidden();
            await expect(async () => {
                await site.call('finishGame');
                await expect(site.station.locator('.arc-card.result')).toBeVisible({ timeout: 300 });
            }).toPass();
            await expectReadable(site, 'Ergebniskarte');
        });
    });
}
