import { useRef } from 'preact/hooks';
import { clamp } from '#domain/math.ts';
import type { Device } from '#application/ports.ts';

/** 3D-Neigung in Grad: Verstärkung und größter Winkel */
const TILT = { horizontal: { gain: 14, max: 10 }, vertical: { gain: 12, max: 9 } };
const PERCENT = 100;

/** Die Karte folgt der Maus; der Lichtreflex wandert mit. */
export function useCardTilt({ hasTouch, prefersReducedMotion }: Device) {
    const cardRef = useRef<HTMLDivElement>(null);
    const setStyle = (values: Record<string, string>) => {
        for (const [name, value] of Object.entries(values)) cardRef.current?.style.setProperty(name, value);
    };
    if (hasTouch || prefersReducedMotion) return { cardRef };
    return {
        cardRef,
        onPointerMove: (event: PointerEvent) => {
            const box = cardRef.current?.getBoundingClientRect();
            if (!box) return;
            const x = (event.clientX - box.left) / box.width;
            const y = (event.clientY - box.top) / box.height;
            const { horizontal, vertical } = TILT;
            setStyle({
                '--ry': `${clamp((x - 0.5) * horizontal.gain, -horizontal.max, horizontal.max)}deg`,
                '--rx': `${clamp((0.5 - y) * vertical.gain, -vertical.max, vertical.max)}deg`,
                '--mx': `${clamp(x * PERCENT, 0, PERCENT)}%`,
                '--my': `${clamp(y * PERCENT, 0, PERCENT)}%`
            });
        },
        onPointerLeave: () => setStyle({ '--rx': '0deg', '--ry': '0deg' })
    };
}
