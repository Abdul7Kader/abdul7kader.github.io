// Zeichnet die offenen Dialoge. Ihr Code wird erst geladen, wenn sie gebraucht werden – oder vorab, sobald der Browser Zeit hat.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { DialogId, DialogParams, OpenDialog } from '#application/dialogs.ts';
import { useApp, useStore } from '../app-context.ts';
import { lazyComponent, type LazyComponent } from '../components/lazy-component.tsx';

const DIALOGS: { [K in DialogId]: LazyComponent<DialogParams[K]> } = {
    station: lazyComponent(async () => (await import('../features/station/station-dialog.tsx')).StationDialog),
    journey: lazyComponent(async () => (await import('../features/journey/journey-dialog.tsx')).JourneyDialog),
    palette: lazyComponent(async () => (await import('../features/palette/palette-dialog.tsx')).PaletteDialog),
    contact: lazyComponent(async () => (await import('../features/contact/contact-dialog.tsx')).ContactDialog),
    cv: lazyComponent(async () => (await import('../features/cv/cv-dialog.tsx')).CvDialog),
    backstage: lazyComponent(async () => (await import('../features/backstage/backstage-dialog.tsx')).BackstageDialog)
};
/** Damit beginnen fast alle Besuche. */
const LIKELY_FIRST: readonly DialogId[] = ['station', 'cv'];

export const preloadDialogs = (): Promise<unknown> => Promise.all(LIKELY_FIRST.map((id) => DIALOGS[id].preload()));

/** Merkt sich, wo der Fokus vor dem Öffnen war, und gibt ihn nach dem Schließen zurück. */
function useFocusReturn(): void {
    const [previous] = useState(() => document.activeElement);
    useEffect(
        () => () => {
            requestAnimationFrame(() => {
                const isFocusFree = !document.activeElement || document.activeElement === document.body;
                if (isFocusFree && previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
            });
        },
        []
    );
}

function DialogSlot({ id, params }: OpenDialog) {
    useFocusReturn();
    // id und params gehören zusammen; diese Verbindung kann TypeScript über den Listenzugriff nicht nachvollziehen.
    const Content = DIALOGS[id] as ComponentType<DialogParams[DialogId]>;
    return <Content {...params} />;
}

export function DialogHost() {
    const dialogs = useStore(useApp().services.dialogs);
    return (
        <>
            {dialogs.map((dialog) => (
                <DialogSlot key={dialog.opening} {...dialog} />
            ))}
        </>
    );
}
