// Aufbau der Seite: Spielwelt, Anzeigen darüber, Dialoge, Meldungen.
import type { OpenDialog } from '#application/dialogs.ts';
import { useApp, useProgress, useStore } from '../app-context.ts';
import { Dock } from '../features/hud/dock.tsx';
import { Hints } from '../features/hud/hints.tsx';
import { Hud } from '../features/hud/hud.tsx';
import { Minimap } from '../features/minimap/minimap.tsx';
import { StartScreen } from '../features/start/start-screen.tsx';
import { Toasts } from '../features/toasts/toasts.tsx';
import { DialogHost } from './dialog-host.tsx';
import { WorldView } from './world-view.tsx';

/** Der Lebenslauf, vom Startbildschirm aus geöffnet, tritt an dessen Stelle. */
const replacesStart = ({ params }: OpenDialog): boolean => 'returnTo' in params && params.returnTo === 'start';

export function AppShell() {
    const { dialogs } = useApp().services;
    const { started } = useProgress();
    const openDialogs = useStore(dialogs);
    const isCovered = openDialogs.length > 0;
    return (
        <>
            <div class={isCovered ? 'is-covered' : ''} inert={isCovered}>
                <WorldView />
                {started && (
                    <>
                        <Hud />
                        <Minimap paused={isCovered} />
                        <Dock />
                        <Hints />
                    </>
                )}
                {!started && !openDialogs.some(replacesStart) && <StartScreen />}
            </div>
            <DialogHost />
            <Toasts />
        </>
    );
}
