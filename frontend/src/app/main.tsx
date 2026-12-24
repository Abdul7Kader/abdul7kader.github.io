// Einstieg der Hauptseite
import { render } from 'preact';
import { readParameter } from '#infrastructure/browser.ts';
import { AppContext, type App } from '#presentation/app-context.ts';
import { AppShell } from '#presentation/app-shell/app-shell.tsx';
import { preloadDialogs } from '#presentation/app-shell/dialog-host.tsx';
import { syncDocument } from '#presentation/app-shell/document-sync.ts';
import { setupShortcuts } from '#presentation/app-shell/shortcuts.ts';
import { createTestApi } from '#presentation/app-shell/test-api.ts';
import { setupPrint } from '#presentation/features/cv/print-cv.tsx';
import { createGameFlow } from '#presentation/game-flow.ts';
import '#presentation/styles/index.css';
import { createServices } from './create-services.ts';

/** Vorladen spätestens nach dieser Zeit, auch wenn der Browser nie zur Ruhe kommt */
const PRELOAD_TIMEOUT_MS = 4000;

const elementById = (id: string): HTMLElement => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Element #${id} fehlt in index.html`);
    return element;
};

/** Direktlinks: ?cv=1, #lebenslauf und #cv zeigen den Lebenslauf, #kontakt das Kontaktformular. */
function followDirectLink({ flow }: App): void {
    if (readParameter('cv') || /lebenslauf|cv/i.test(location.hash)) flow.open('cv', { returnTo: 'start' });
    else if (/kontakt|contact/i.test(location.hash)) flow.open('contact', {});
}

function preloadWhenIdle(): void {
    if ('requestIdleCallback' in window) requestIdleCallback(() => void preloadDialogs(), { timeout: PRELOAD_TIMEOUT_MS });
    else setTimeout(() => void preloadDialogs(), PRELOAD_TIMEOUT_MS);
}

const services = await createServices(import.meta.env.BASE_URL);
const app: App = { services, ...createGameFlow(services) };

syncDocument(services.i18n, services.theme);
setupShortcuts(app);
setupPrint(app, elementById('print'));
followDirectLink(app);
render(
    <AppContext.Provider value={app}>
        <AppShell />
    </AppContext.Provider>,
    elementById('app')
);
preloadWhenIdle();
window.cvApp = createTestApi(app);
