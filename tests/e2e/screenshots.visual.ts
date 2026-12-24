// Bilder aller wichtigen Ansichten für den Vorher-Nachher-Vergleich. Kein Test, läuft nur auf Zuruf:
//   npm run screenshots                        → shots/
//   SHOTS_LANGUAGE=en SHOTS_THEME=dark SHOTS_DIR=shots/en npm run screenshots
import { expect, test, type Site } from './support/site.ts';

const directory = process.env['SHOTS_DIR'] ?? 'shots';
const language = process.env['SHOTS_LANGUAGE'] === 'en' ? 'en' : 'de';
const theme = process.env['SHOTS_THEME'] === 'dark' ? 'dark' : 'light';
const SETTLE_MS = 700;

const facts = (chapter: 'arrival' | 'school' | 'career' | 'lab' | 'projects' | 'lake') => (site: Site) => site.openStation(chapter, true);
const finale = async (site: Site) => {
    await site.discoverAll();
    await site.openStation('finale');
};

const SCENES: Record<string, (site: Site) => Promise<unknown>> = {
    '02-welt': async () => undefined,
    '03-ankunft-story': (site) => site.openStation('arrival'),
    '03b-ankunft-antwort': async (site) => {
        await site.openStation('arrival');
        await site.station.locator('.quiz-opts button').nth(2).click();
    },
    '04-ankunft-fakten': facts('arrival'),
    '05-bildungsweg': facts('school'),
    '06-business': facts('career'),
    '07-techlab': facts('lab'),
    '08-projekte': facts('projects'),
    '09-freizeit': facts('lake'),
    '10-spiel-intro': async (site) => {
        await site.openStation('career');
        await site.station.locator('.game-card .btn').click();
    },
    '11-kapitel': (site) => site.call('open', 'journey'),
    '12-suche': (site) => site.call('open', 'palette'),
    '13-kontakt': (site) => site.call('open', 'contact'),
    '14-lebenslauf': (site) => site.call('openCv'),
    '15-finale': finale,
    '16-finale-fragen': async (site) => {
        await finale(site);
        await site.station.locator('.ask-me').evaluate((element) => element.scrollIntoView());
    },
    '17-kontakt-frage': async (site) => {
        await finale(site);
        await site.station.locator('.ask-list button').first().click();
    }
};

test.use({ contextOptions: { reducedMotion: 'reduce' }, deviceScaleFactor: 1 });

const capture = async (site: Site, name: string, project: string) => {
    await site.page.evaluate(() => document.fonts.ready);
    await site.page.waitForTimeout(SETTLE_MS);
    await site.page.screenshot({ path: `${directory}/${project === 'handy' ? 'm' : 'd'}-${name}.png` });
};

test('01-start', async ({ site }, { project }) => {
    await site.open({ language, theme });
    await expect(site.page.locator('#start')).toBeVisible();
    await capture(site, '01-start', project.name);
});
for (const [name, show] of Object.entries(SCENES)) {
    test(name, async ({ site }, { project }) => {
        await site.open({ language, theme });
        await site.call('start');
        await show(site);
        await capture(site, name, project.name);
    });
}
