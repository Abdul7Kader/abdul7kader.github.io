import { type Locator } from '@playwright/test';
import { CHAPTERS } from '#shared/contracts/chapters.ts';
import { expect, test } from './support/site.ts';

/** Typische Wörter der deutschen Oberfläche. Eigennamen wie „Westfalen-Kolleg“ sind erlaubt. */
const GERMAN =
    /\b(Kapitel|Lebenslauf|Weiter|Zurück|Schließen|Spielen|Nächstes|Sterne|entdeckt|Fakten|Länder|Sprachen|Freizeit|Ehrenamt|Nachricht|bereist|Heimat|Bestwert|Punkte|Minispiel|Betreten|Suchen|gesperrt|Fertig|Fundament|Bitte|Ihr|Ihre|Sie|und|oder|mit|für|seit|heute|aktuell|Unternehmen|Kenntnisse|Berufserfahrung|Bildungsweg)\b/g;

/** Sichtbarer Text samt Beschriftungen für Vorleseprogramme; Elemente mit eigener Sprachangabe zählen nicht. */
const germanWords = async (root: Locator): Promise<string[]> => {
    const text = await root.evaluate((element) => {
        const parts: string[] = [];
        const read = (node: Element) => {
            if (node.hasAttribute('lang') || getComputedStyle(node).display === 'none') return;
            for (const name of ['title', 'aria-label', 'placeholder']) parts.push(node.getAttribute(name) ?? '');
            for (const child of node.childNodes) {
                if (child instanceof Element) read(child);
                else if (child.nodeType === Node.TEXT_NODE) parts.push(child.nodeValue ?? '');
            }
        };
        read(element);
        return parts.join(' ');
    });
    return text.match(GERMAN) ?? [];
};

test('Im englischen Modus steht nirgends deutscher Text', async ({ site }) => {
    test.slow();
    await site.open({ language: 'en' });
    await expect(site.page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(site.page).toHaveTitle(/Interactive CV/);
    expect(await germanWords(site.page.locator('#start'))).toEqual([]);

    await site.call('start');
    expect(await germanWords(site.page.locator('#hud'))).toEqual([]);
    await site.openStation('arrival');
    expect(await germanWords(site.station)).toEqual([]);
    await site.station.locator('.game-card .btn').click();
    await expect(site.station.locator('.arc-go')).toBeVisible();
    expect(await germanWords(site.station)).toEqual([]);
    await site.closeStation();

    for (const chapter of CHAPTERS) {
        await site.openStation(chapter, true);
        await expect(site.station.locator('.info, .finale')).toBeVisible();
        expect(await germanWords(site.station), chapter).toEqual([]);
        await site.closeStation();
    }
    for (const dialog of ['journey', 'palette', 'contact', 'backstage'] as const) {
        await site.call('open', dialog);
        await expect(site.dialog(dialog)).toBeVisible();
        expect(await germanWords(site.dialog(dialog)), dialog).toEqual([]);
        await site.call('close', dialog);
    }
    await site.call('openCv');
    await expect(site.dialog('cv')).toBeVisible();
    expect(await germanWords(site.dialog('cv'))).toEqual([]);
});

test('Umschalten ohne Neuladen übersetzt auch offene Dialoge; der Spielstand bleibt', async ({ site }) => {
    await site.open({ language: 'en' });
    await site.call('start');
    await site.openStation('lab', true);
    await site.call('setLanguage', 'de');
    await expect(site.page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(site.station).toContainText('KI-Kompetenzen');
    expect(await site.call('state')).toMatchObject({ visited: 1 });
});
