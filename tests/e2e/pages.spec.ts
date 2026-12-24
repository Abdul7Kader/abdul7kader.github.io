import { expect, test } from './support/site.ts';

for (const language of ['de', 'en'] as const) {
    test(`Linkseite (${language})`, async ({ site }) => {
        await site.page.goto(`/links/?lang=${language}`);
        await expect(site.page.locator('.link')).not.toHaveCount(0);
        await expect(site.page.locator('.photo')).toHaveJSProperty('complete', true);
        expect(await site.page.locator('.photo').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    });
    test(`Datenschutz (${language})`, async ({ site }) => {
        await site.page.goto(`/datenschutz.html?lang=${language}`);
        await expect(site.page.locator(`article[lang=${language}] h1`)).toBeVisible();
        await expect(site.page.locator('article:visible')).toHaveCount(1);
    });
}

test('Editor: Übersetzung enthält nur Abweichungen, Fehler werden gemeldet', async ({ site, isMobile }) => {
    test.skip(isMobile, 'Wird am Rechner benutzt.');
    await site.page.goto('/admin.html');
    const result = site.page.locator('.result');
    await expect(result.getByLabel('Ergebnis')).toHaveValue(/"profileImage"/);
    await site.page.getByRole('button', { name: 'Englisch' }).click();
    await expect(result.getByLabel('Ergebnis')).toHaveValue(/Arrival & Travel/);
    await expect(result.getByLabel('Ergebnis')).not.toHaveValue(/"profileImage"/);
    await site.page.getByLabel('Wohnort').fill('');
    await expect(result).toContainText('location');
});

test('Editor erzeugt persönliche Links', async ({ site, isMobile }) => {
    test.skip(isMobile, 'Wird am Rechner benutzt.');
    await site.page.goto('/admin.html');
    await site.page.getByLabel(/^Firma/).fill('Muster & Co');
    await expect(site.page.locator('output')).toHaveText(/\/\?firma=Muster\+%26\+Co$/);
});
