import { render } from 'preact';
import { AppContext, type App } from '../../app-context.ts';
import { CvPage } from './cv-page.tsx';

/** Strg+P druckt immer den kompakten Lebenslauf – auch mitten im Spiel. */
export function setupPrint(app: App, host: HTMLElement): void {
    // render() zeichnet sofort; der Browser liest die Seite direkt nach „beforeprint“ aus.
    window.addEventListener('beforeprint', () =>
        render(
            <AppContext.Provider value={app}>
                <div class="cv-sheet">
                    <CvPage />
                </div>
            </AppContext.Provider>,
            host
        )
    );
    window.addEventListener('afterprint', () => render(null, host));
}
