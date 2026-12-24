// Rahmen aller Dialoge. Während einer offen ist, sind Welt und darunterliegende Dialoge „inert“:
// Tastatur und Vorleseprogramme bleiben damit von selbst im obersten Dialog.
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { DialogId } from '#application/dialogs.ts';
import { useApp, useI18n, useStore } from '../app-context.ts';

interface DialogProps {
    id: DialogId;
    /** Name für Vorleseprogramme: als Text oder als id der Überschrift */
    label?: string;
    labelledBy?: string;
    /** Klick neben das Fenster schließt; ohne Angabe passiert nichts */
    onBackdropClick?: () => void;
    children: ComponentChildren;
}

export function Dialog({ id, label, labelledBy, onBackdropClick, children }: DialogProps) {
    const { dialogs } = useApp().services;
    const section = useRef<HTMLElement>(null);
    const isTop = useStore(dialogs).at(-1)?.id === id;

    // Hat der Inhalt keinen eigenen Startpunkt gesetzt, bekommt das Fenster selbst den Fokus.
    useLayoutEffect(() => {
        const element = section.current;
        if (element && !element.contains(document.activeElement)) element.focus({ preventScroll: true });
    }, []);

    return (
        <section
            id={id}
            ref={section}
            class="overlay"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            aria-labelledby={labelledBy}
            tabIndex={-1}
            inert={!isTop}
            onPointerDown={(event) => {
                if (event.target === event.currentTarget) onBackdropClick?.();
            }}
        >
            {children}
        </section>
    );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
    const { t } = useI18n();
    return (
        <button type="button" class="close" title={t('common.close')} aria-label={t('common.close')} onClick={onClick}>
            ✕
        </button>
    );
}

interface DialogHeadProps {
    kicker: string;
    title: string;
    titleId?: string;
    children?: ComponentChildren;
}

export function DialogHead({ kicker, title, titleId, children }: DialogHeadProps) {
    return (
        <header class="plain-head">
            <span class="kicker">{kicker}</span>
            <h2 id={titleId}>{title}</h2>
            {children && <p class="muted">{children}</p>}
        </header>
    );
}
