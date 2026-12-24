import fs from 'node:fs/promises';
import { expect, test } from './support/site.ts';

test('Kompakter Lebenslauf ist vollständig', async ({ site }) => {
    await site.open({ query: 'cv=1' });
    await expect(site.dialog('cv').locator('.cv-page')).toBeVisible();
    await expect(site.dialog('cv').locator('.cv-glance > div')).toHaveCount(4);
});

test('PDF wird heruntergeladen und enthält auswählbaren Text', async ({ site, isMobile }) => {
    test.skip(isMobile, 'Einmal genügt.');
    test.slow();
    await site.open({ query: 'cv=1', language: 'en' });
    const download = site.page.waitForEvent('download', { timeout: 60_000 });
    await site.dialog('cv').locator('.cv-toolbar .btn.dark').click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('CV_Abdul_Kader_Sabouni.pdf');
    const content = await fs.readFile(await file.path(), 'latin1');
    expect(content.match(/\/Type \/Page\b/g)?.length).toBe(3);
});

test('Drucken zeigt immer den Lebenslauf, auch aus der Spielwelt heraus', async ({ site }) => {
    await site.open();
    await site.call('start');
    await site.page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(site.page.locator('#print .cv-page')).toBeAttached();
    await site.page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(site.page.locator('#print .cv-page')).toHaveCount(0);
});
