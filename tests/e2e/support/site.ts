// Bedienung der Seite aus Sicht der Tests. Die Tests beschreiben nur noch, was geprüft wird.
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import type { ChapterId, ExplorableChapterId } from '#shared/contracts/chapters.ts';
import type { Language } from '#shared/languages.ts';
import type { TestApi } from '#presentation/app-shell/test-api.ts';
import { sampleActivity } from './sample-activity.ts';

/** Meldungen der Browser zu Ausfällen, die ein Test absichtlich herbeiführt. Jeder Browser formuliert sie anders. */
const SIMULATED_FAILURE = /Failed to load resource|formsubmit\.co/;
/** etwas länger, als die Ergebniskarte nach dem Ende auf sich warten lässt */
const RESULT_TIMEOUT_MS = 1500;

type Theme = 'light' | 'dark';
type Method = keyof TestApi;

interface OpenOptions {
    language?: Language;
    theme?: Theme;
    /** weitere Angaben in der Adresse, z. B. firma=Muster */
    query?: string;
    hash?: string;
}

export class Site {
    readonly page: Page;
    readonly errors: string[] = [];

    constructor(page: Page) {
        this.page = page;
        page.on('pageerror', ({ message }) => this.errors.push(message));
        page.on('console', (message) => {
            if (message.type() === 'error' && !SIMULATED_FAILURE.test(message.text())) this.errors.push(message.text());
        });
    }

    /** Fremde Dienste antworten im Test nicht wirklich: keine Anfragen an GitHub oder FormSubmit. */
    async isolate(): Promise<void> {
        await this.page.route('https://api.github.com/**', (route) => route.fulfill({ status: 403, body: '{}' }));
        await this.page.route('**/api/v1/activity.json', (route) => route.fulfill({ json: sampleActivity() }));
        await this.page.route('https://formsubmit.co/**', (route) => route.fulfill({ json: { success: 'true' } }));
    }

    async open({ language = 'de', theme = 'light', query = '', hash = '' }: OpenOptions = {}): Promise<void> {
        await this.page.goto(`/?lang=${language}&theme=${theme}${query && `&${query}`}${hash}`);
        await this.page.waitForFunction(() => window.cvApp !== undefined);
    }

    /** Ruft die Fernbedienung der Seite auf (presentation/app-shell/test-api.ts). */
    call<M extends Method>(method: M, ...parameters: Parameters<TestApi[M]>): Promise<Awaited<ReturnType<TestApi[M]>>> {
        return this.page.evaluate(
            ([name, values]) => {
                const command = window.cvApp?.[name] as ((...args: unknown[]) => unknown) | undefined;
                if (!command) throw new Error(`cvApp.${name} fehlt`);
                return command(...values) as never;
            },
            [method, parameters] as const
        );
    }

    async openStation(chapter: ChapterId, showFacts = false): Promise<void> {
        await this.call('openStation', chapter, showFacts);
        await expect(this.station).toBeVisible();
    }
    async closeStation(): Promise<void> {
        await this.call('close', 'station');
        await expect(this.station).toBeHidden();
    }
    /** Zeigt die Fakten aller Kapitel an, damit sich das Finale öffnet. */
    async discoverAll(): Promise<void> {
        for (const [index, chapter] of (await this.explorableChapters()).entries()) {
            await this.openStation(chapter, true);
            await expect.poll(async () => (await this.call('state')).visited).toBe(index + 1);
            await this.closeStation();
        }
    }
    async explorableChapters(): Promise<ExplorableChapterId[]> {
        return (await this.call('chapters')).filter((chapter): chapter is ExplorableChapterId => chapter !== 'finale');
    }

    async startGame(): Promise<void> {
        await this.station.locator('.game-card .btn').click();
        await this.station.locator('.arc-go').click();
        await expect(this.station.locator('.arc-ov')).toBeHidden();
    }
    /** Beendet das Spiel, sobald der Countdown vorbei ist – wie lange er dauert, hängt vom Rechner ab. */
    async finishGame(): Promise<void> {
        await expect(async () => {
            await this.call('finishGame');
            await expect(this.station.locator('.arc-card.result')).toBeVisible({ timeout: RESULT_TIMEOUT_MS });
        }).toPass();
    }

    dialog(id: string): Locator {
        return this.page.locator(`#${id}[role=dialog]`);
    }
    get station(): Locator {
        return this.dialog('station');
    }
}

/** Jeder Test bekommt eine frische Seite und schlägt fehl, wenn sie dabei einen Fehler meldet. */
export const test = base.extend<{ site: Site }>({
    site: async ({ page }, use) => {
        const site = new Site(page);
        await site.isolate();
        await use(site);
        expect(site.errors).toEqual([]);
    }
});
export { expect };
