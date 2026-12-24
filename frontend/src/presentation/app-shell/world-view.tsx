import { useLayoutEffect, useRef } from 'preact/hooks';
import { useApp, useI18n } from '../app-context.ts';

/** Leinwand der Spielwelt. Alles darin zeichnet die Welt selbst; Preact legt nur die Elemente an. */
export function WorldView() {
    const { world } = useApp();
    const { t } = useI18n();
    const canvas = useRef<HTMLCanvasElement>(null);
    const bubbles = useRef<HTMLDivElement>(null);
    const joystick = useRef<HTMLDivElement>(null);
    const knob = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        if (!canvas.current || !bubbles.current || !joystick.current || !knob.current) return;
        world.mount({ canvas: canvas.current, bubbles: bubbles.current, joystick: joystick.current, knob: knob.current });
    }, []);
    return (
        <>
            <canvas id="world" ref={canvas} role="img" aria-label={t('hud.worldAria')} />
            <div id="vignette" aria-hidden="true" />
            <div id="bubbles" ref={bubbles} aria-hidden="true" />
            <div id="joystick" ref={joystick} class="hidden">
                <div id="joystick-knob" ref={knob} />
            </div>
        </>
    );
}
