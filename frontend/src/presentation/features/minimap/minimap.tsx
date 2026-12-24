// Karte unten rechts: Kapitel, sichtbarer Ausschnitt und Spielfigur. Ein Klick läuft hin.
import { useEffect, useRef } from 'preact/hooks';
import { nextChapter } from '#domain/progress/progress.ts';
import { useApp, useI18n } from '../../app-context.ts';
import { WORLD } from '../../world/config/layout.ts';
import { createMinimapPainter } from './draw-minimap.ts';

/** Für den Positionspunkt reichen wenige Bilder je Sekunde. */
const REDRAW_MS = 200;

export function Minimap({ paused }: { paused: boolean }) {
    const {
        services: { progress, sound },
        world
    } = useApp();
    const { t } = useI18n();
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!canvas.current) return;
        const paint = createMinimapPainter(canvas.current, world);
        const draw = () => paint({ visited: progress.get().visited, next: nextChapter(progress.get()) });
        draw();
        if (paused) return;
        const timer = setInterval(draw, REDRAW_MS);
        return () => clearInterval(timer);
    }, [paused]);

    const walkTo = ({ clientX, clientY }: MouseEvent) => {
        if (!canvas.current) return;
        const { left, top, width, height } = canvas.current.getBoundingClientRect();
        sound.play('click');
        world.walkNear({ x: ((clientX - left) / width) * WORLD.width, y: ((clientY - top) / height) * WORLD.height });
    };

    // Reine Zusatzhilfe für Maus und Finger; mit der Tastatur führt „M“ zur Kapitelübersicht.
    return (
        <aside id="minimap" class="glass" title={t('hud.minimap')} onClick={walkTo}>
            <canvas id="minimap-cnv" ref={canvas} />
        </aside>
    );
}
