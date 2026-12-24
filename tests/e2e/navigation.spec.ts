import { expect, test } from './support/site.ts';

test('Start mit der Eingabetaste, Kürzel in der Welt, Esc schließt', async ({ site, isMobile }) => {
    test.skip(isMobile, 'Tastatur');
    await site.open();
    const { keyboard } = site.page;
    await expect(site.page.locator('.cta-btn.primary')).toBeFocused();
    await keyboard.press('Enter');
    await expect(site.page.locator('#hud')).toBeVisible();
    for (const [key, dialog] of [
        ['m', 'journey'],
        ['l', 'cv'],
        ['/', 'palette'],
        ['Control+k', 'palette']
    ] as const) {
        await keyboard.press(key);
        await expect(site.dialog(dialog)).toBeVisible();
        await keyboard.press('Escape');
        await expect(site.dialog(dialog)).toBeHidden();
    }
});

test('Hinter einem Dialog ist nichts bedienbar; danach kehrt der Fokus zurück', async ({ site, isMobile }) => {
    test.skip(isMobile, 'Tastatur');
    await site.open();
    await site.call('start');
    await site.page.locator('#btn-contact').click();
    await expect(site.dialog('contact')).toBeVisible();
    await expect(site.page.locator('.is-covered')).toHaveAttribute('inert');
    await site.page.keyboard.press('Escape');
    await expect(site.page.locator('#btn-contact')).toBeFocused();
});

test('Suche findet Inhalte und führt hin', async ({ site }) => {
    await site.open();
    await site.call('start');
    await site.call('open', 'palette');
    await site.page.locator('#pal-q').fill('Java');
    await expect(site.page.locator('.pal-item').first()).toBeVisible();
    await site.page.keyboard.press('Enter');
    await expect(site.dialog('palette')).toBeHidden();
});

test('Kapitelübersicht zeigt alle sieben Stationen', async ({ site }) => {
    await site.open();
    await site.call('start');
    await site.call('open', 'journey');
    await expect(site.page.locator('#journey-list li')).toHaveCount(7);
});

test('Die Spielfigur läuft zum Kapitel und betritt es', async ({ site }) => {
    await site.open();
    await site.call('start');
    await site.call('walkTo', 'arrival');
    await expect(site.station).toBeVisible({ timeout: 20_000 });
});

test('„Hinter den Kulissen“ zeigt fünf Fakten', async ({ site }) => {
    await site.open();
    await site.call('start');
    await site.call('celebrate');
    await site.call('open', 'backstage');
    await expect(site.page.locator('.bs-facts li')).toHaveCount(5);
});

for (const [address, dialog] of [
    ['#lebenslauf', 'cv'],
    ['#kontakt', 'contact']
] as const) {
    test(`Direktlink ${address}`, async ({ site }) => {
        await site.open({ hash: address });
        await expect(site.dialog(dialog)).toBeVisible();
        await site.page.keyboard.press('Escape');
        await expect(site.page.locator('#start')).toBeVisible();
    });
}

test('Persönlicher Link begrüßt mit Name und Firma', async ({ site }) => {
    await site.open({ query: 'name=Erika&firma=Musterfirma' });
    await expect(site.page.locator('.eyebrow')).toContainText('Erika');
    await expect(site.page.locator('.eyebrow')).toContainText('Musterfirma');
});
