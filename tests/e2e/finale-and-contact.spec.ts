import { type Route } from '@playwright/test';
import { expect, test, type Site } from './support/site.ts';

const COMPANY = 'Musterfirma GmbH';

async function openFinale(site: Site): Promise<void> {
    await site.open();
    await site.call('start');
    await site.discoverAll();
    await site.openStation('finale');
}
const message = (site: Site) => site.dialog('contact').locator('[name=message]');

async function fillForm(site: Site): Promise<void> {
    const form = site.dialog('contact');
    await form.locator('[name=name]').fill('Erika Muster');
    await form.locator('[name=email]').fill('erika@example.com');
    await form.locator('[name=consent]').check();
}
const submit = (site: Site) => site.dialog('contact').locator('[type=submit]').click();

test('Eine Gesprächsfrage landet in der Nachricht; eigener Text bleibt erhalten', async ({ site }) => {
    await openFinale(site);
    const question = site.station.locator('.ask-list button').nth(1);
    const text = (await question.textContent()) ?? '';
    await question.click();
    await expect(message(site)).toHaveValue(new RegExp(text.replace(/[.?*+()]/g, '\\$&')));

    const topics = site.dialog('contact').locator('.cf-topics button');
    await topics.nth(0).click();
    await expect(message(site)).not.toHaveValue(new RegExp(text.slice(0, 20)));
    await message(site).fill('Eigener Text');
    await topics.nth(1).click();
    await expect(message(site)).toHaveValue('Eigener Text');
});

test('Der Firmenname aus dem Finale steht im Formular; Esc schließt nur den obersten Dialog', async ({ site }) => {
    await openFinale(site);
    await site.page.locator('#firm-input').fill(COMPANY);
    await site.station.locator('.firm-next button').click();
    await expect(site.dialog('contact').locator('[name=company]')).toHaveValue(COMPANY);
    await site.page.keyboard.press('Escape');
    await expect(site.dialog('contact')).toBeHidden();
    await expect(site.station).toBeVisible();
});

test('Wer sofort lostippt, behält den Cursor in seinem Feld', async ({ site }) => {
    await site.open();
    const focused = await site.page.evaluate(
        () =>
            new Promise<string | null | undefined>((resolve) => {
                const observer = new MutationObserver(() => {
                    const email = document.querySelector<HTMLInputElement>('#contact [name=email]');
                    if (!email) return;
                    observer.disconnect();
                    email.focus();
                    setTimeout(() => resolve(document.activeElement?.getAttribute('name')), 500);
                });
                observer.observe(document.body, { childList: true, subtree: true });
                window.cvApp?.open('contact');
            })
    );
    expect(focused).toBe('email');
});

test('Unvollständige Angaben werden erklärt', async ({ site }) => {
    await site.open({ hash: '#kontakt' });
    await submit(site);
    await expect(site.dialog('contact').locator('.cf-err')).toBeVisible();
    await expect(site.dialog('contact').locator('[name=name]')).toBeFocused();
});

const ANSWERS: { name: string; respond: (route: Route) => Promise<void>; isSent: boolean }[] = [
    { name: 'Erfolg', respond: (route) => route.fulfill({ json: { success: 'true' } }), isSent: true },
    { name: 'Erfolg ohne JSON', respond: (route) => route.fulfill({ contentType: 'text/html', body: '<html>ok</html>' }), isSent: true },
    {
        name: 'gemeldeter Fehler',
        respond: (route) => route.fulfill({ json: { success: 'false', message: 'This form needs Activation.' } }),
        isSent: false
    },
    { name: 'Serverfehler', respond: (route) => route.fulfill({ status: 500, body: '' }), isSent: false },
    { name: 'keine Verbindung', respond: (route) => route.abort(), isSent: false }
];
for (const { name, respond, isSent } of ANSWERS) {
    test(`Kontaktformular, Antwort des Versanddienstes: ${name}`, async ({ site }) => {
        await site.page.route('https://formsubmit.co/**', respond);
        await site.open({ hash: '#kontakt' });
        await fillForm(site);
        await message(site).fill('Guten Tag');
        await submit(site);
        if (isSent) {
            await expect(site.dialog('contact')).toBeHidden();
            await expect(site.page.locator('.toast')).toBeVisible();
        } else {
            await expect(site.dialog('contact').locator('.cf-err a[href^="mailto:"]')).toBeVisible();
        }
    });
}
