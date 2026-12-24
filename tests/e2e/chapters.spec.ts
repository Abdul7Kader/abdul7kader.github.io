import { EXPLORABLE_CHAPTERS } from '#shared/contracts/chapters.ts';
import { expect, test } from './support/site.ts';

/** Was es nur in diesem Kapitel gibt */
const SPECIALS = {
    arrival: '.wm-svg',
    school: '.timeline',
    career: '.timeline',
    lab: '.gh-grid',
    projects: '.pv-cnv',
    lake: '.vol'
} as const;

for (const chapter of EXPLORABLE_CHAPTERS) {
    test(`Kapitel ${chapter}: Frage, Minispiel, Fakten`, async ({ site }) => {
        await site.open();
        await site.call('start');
        await site.openStation(chapter);

        const answers = site.station.locator('.quiz-opts button');
        await expect(answers).toHaveCount(3);
        await answers.first().click();
        await expect(site.station.locator('.quiz-reveal')).toHaveText(/.{30,}/);
        await expect(answers.first()).toBeDisabled();
        await expect(site.station.locator('.quiz')).not.toContainText('{');

        await site.startGame();
        await expect
            .poll(() => site.station.locator('canvas.arc-cnv').evaluate((canvas: HTMLCanvasElement) => canvas.width))
            .toBeGreaterThan(300);
        await site.finishGame();
        await site.station.locator('.arc-next').click();

        await expect(site.station.locator('.achv')).toBeVisible();
        await expect(site.station.locator('.benefit')).toBeVisible();
        await expect(site.station.locator('.teaser')).toBeVisible();
        await expect(site.station.locator(SPECIALS[chapter]).first()).toBeAttached();
    });
}

test('Wer auf Start tippt, bevor das Spiel geladen ist, spielt trotzdem', async ({ site }) => {
    let deliver = (): void => undefined;
    const isDelivered = new Promise<void>((resolve) => (deliver = resolve));
    await site.page.route('**/assets/stamp-jet-*.js', async (route) => {
        await isDelivered;
        await route.continue();
    });
    await site.open();
    await site.call('start');
    await site.openStation('arrival');
    await site.startGame();
    deliver();
    await site.finishGame();
});

test('Ein Klick neben das Fenster schließt es, aber nicht während eines Spiels', async ({ site, isMobile }) => {
    test.skip(isMobile, 'Auf dem Handy füllt das Fenster den Bildschirm.');
    await site.open();
    await site.call('start');
    await site.openStation('school');
    await site.startGame();
    await site.page.mouse.click(5, 400);
    await expect(site.station.locator('canvas.arc-cnv')).toBeVisible();
    await site.station.locator('.mg-foot button').click();
    await site.page.mouse.click(5, 400);
    await expect(site.station).toBeHidden();
});

test('Tech-Lab: GitHub-Übersicht mit allen Zeiträumen', async ({ site }) => {
    await site.open();
    await site.call('start');
    await site.openStation('lab', true);
    await expect(site.station.locator('.gh-overview > div')).toHaveCount(4);
    await expect(site.station.locator('.gh-scope')).toBeVisible();
});

test('Das Finale öffnet sich erst nach allen sechs Kapiteln', async ({ site }) => {
    await site.open();
    await site.call('start');
    expect(await site.call('state')).toMatchObject({ visited: 0, locked: true });
    await site.discoverAll();
    expect(await site.call('state')).toEqual({ visited: 6, all: true, locked: false });
});
