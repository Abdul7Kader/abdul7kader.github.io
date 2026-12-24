import type { ComponentChildren } from 'preact';

const KEY = /\[([^\]]+)\]/;

/** Zeigt [W] in einem Text als Taste an. */
export function TextWithKeys({ text }: { text: string }) {
    return <>{text.split(KEY).map((part, index) => (index % 2 ? <kbd key={index}>{part}</kbd> : part))}</>;
}

/** Setzt ein Element an die Stelle eines Platzhalters, z. B. den hervorgehobenen Namen in „Hallo, ich bin {name}.“ */
export function TextWithElement({ text, placeholder, children }: { text: string; placeholder: string; children: ComponentChildren }) {
    const [before, after] = text.split(placeholder);
    return (
        <>
            {before}
            {children}
            {after}
        </>
    );
}
