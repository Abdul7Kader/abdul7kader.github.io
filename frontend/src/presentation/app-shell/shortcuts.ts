// Tastenkürzel der ganzen Seite. Laufen und Betreten gehören zur Spielwelt (world/input.ts).
import type { App } from '../app-context.ts';

const isTyping = (target: EventTarget | null): boolean => target instanceof Element && target.closest('input, textarea') !== null;
const isOnControl = (target: EventTarget | null): boolean => target instanceof Element && target.closest('button, a') !== null;

export function setupShortcuts({ flow, services: { dialogs, progress } }: App): void {
    const onStartScreen: Record<string, () => void> = {
        enter: flow.start,
        l: () => flow.open('cv', { returnTo: 'start' })
    };
    const inWorld: Record<string, () => void> = {
        '/': () => flow.open('palette', {}),
        m: () => flow.open('journey', {}),
        l: () => flow.open('cv', { returnTo: 'world' }),
        g: flow.walkToNext
    };

    function togglePalette(): void {
        if (dialogs.top() === 'palette') flow.close('palette');
        else if (!dialogs.top() && progress.get().started) flow.open('palette', {});
    }

    window.addEventListener('keydown', (event) => {
        const key = event.key.toLowerCase();
        const top = dialogs.top();
        if (key === 'escape') {
            if (top) flow.close(top);
            return;
        }
        if ((event.ctrlKey || event.metaKey) && key === 'k') {
            event.preventDefault();
            togglePalette();
            return;
        }
        if (top || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
        if (key === 'enter' && isOnControl(event.target)) return; // der Knopf selbst reagiert
        const action = (progress.get().started ? inWorld : onStartScreen)[key];
        if (!action) return;
        event.preventDefault();
        action();
    });
}
