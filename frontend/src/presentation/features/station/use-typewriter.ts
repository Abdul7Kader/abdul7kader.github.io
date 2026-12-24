import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../../app-context.ts';

const CHARACTERS_PER_TICK = 2;
const TICK_MS = 16;

/** Text erscheint Zeichen für Zeichen; finish() zeigt ihn sofort ganz. */
export function useTypewriter(text: string) {
    const { prefersReducedMotion } = useApp().services.device;
    const [length, setLength] = useState(prefersReducedMotion ? text.length : 0);
    const finished = length >= text.length;
    useEffect(() => {
        if (finished) return undefined;
        const timer = setInterval(() => setLength((shown) => shown + CHARACTERS_PER_TICK), TICK_MS);
        return () => clearInterval(timer);
    }, [finished]);
    return { visibleText: text.slice(0, length), finished, finish: () => setLength(text.length) };
}
