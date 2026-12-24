import { useEffect, useState } from 'preact/hooks';

const GROW_DELAY_MS = 80;

/** Balken, der nach dem Einblenden auf seine Länge wächst (Übergang in facts.css) */
export function ProgressBar({ percent, class: className, barClass = 'bar' }: { percent: number; class?: string; barClass?: string }) {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const timer = setTimeout(() => setWidth(percent), GROW_DELAY_MS);
        return () => clearTimeout(timer);
    }, [percent]);
    return (
        <div class={barClass}>
            <i class={className} style={{ width: `${width}%`, '--full': `${percent}%` }} />
        </div>
    );
}
