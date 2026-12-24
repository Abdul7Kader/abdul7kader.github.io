// Dekoration: Laternen, Bänke, Wegweiser, Steg, Brunnen, Flugzeug und die Fähnchen vor entdeckten Kapiteln.
import type { Translator } from '#application/i18n/translator.ts';
import {
    ellipse,
    fillEllipse,
    fillPolygon,
    fillRect,
    fillRoundedRect,
    setStroke,
    signText,
    strokeLine,
    type Context
} from '../../canvas/shapes.ts';
import type { Box } from '../geometry.ts';

const SHADOW = 'rgba(25,50,20,0.2)';
const LAMP = { post: '#3d4a5c', head: '#2b3646', light: '#ffe9a8' };
const BENCH = { wood: '#8a5a35', legs: '#4a4a4a' };
const SIGNPOST = { post: '#7a5235', stations: '#2ec4b6', start: '#ff8a3d', text: '#fff' };
const DOCK = { planks: '#9b6b40', gaps: 'rgba(70,40,15,0.5)', posts: '#6b4a2f' };

export type PropKind = 'lamp' | 'bench' | 'signpost' | 'dock';
interface PropSprite {
    /** Umriss relativ zum Fußpunkt – für Bildgröße und Verdeckung */
    box: Box;
    /** Zeichnet mit dem Fußpunkt im Ursprung */
    paint: (c: Context, t: Translator) => void;
}

/** Lichtpunkt der Laterne (für den Nachtmodus) relativ zum Fußpunkt */
export const LAMP_LIGHT = { x: 0, y: -60 };

export const PROP_SPRITES: Record<PropKind, PropSprite> = {
    lamp: {
        box: [-28, -88, 28, 6], // mit Platz für den Lichtschein bei Nacht
        paint(c) {
            fillEllipse(c, SHADOW, 4, 2, 8, 3);
            fillRect(c, LAMP.post, -2, -56, 4, 56);
            fillRoundedRect(c, LAMP.head, -7, -66, 14, 12, 4);
            fillRoundedRect(c, LAMP.light, -4, -63, 8, 7, 2);
        }
    },
    bench: {
        box: [-32, -22, 32, 8],
        paint(c) {
            fillEllipse(c, SHADOW, 0, 2, 30, 5);
            fillRoundedRect(c, BENCH.wood, -28, -20, 56, 8, 2);
            fillRoundedRect(c, BENCH.wood, -28, -10, 56, 6, 2);
            fillRect(c, BENCH.legs, -24, -6, 4, 8);
            fillRect(c, BENCH.legs, 20, -6, 4, 8);
        }
    },
    signpost: {
        box: [-48, -84, 48, 6],
        paint(c, t) {
            const board = (text: string, y: number, color: string, rotation: number) => {
                c.save();
                c.translate(0, y);
                c.rotate(rotation);
                fillRoundedRect(c, color, -40, -9, 80, 18, 4);
                signText(c, text, 0, 0, 10, SIGNPOST.text, 800);
                c.restore();
            };
            fillRect(c, SIGNPOST.post, -3, -70, 6, 72);
            board(t('world.signs.toStations'), -68, SIGNPOST.stations, -0.05);
            board(t('world.signs.toStart'), -40, SIGNPOST.start, 0.06);
        }
    },
    dock: {
        box: [-24, -72, 24, 42],
        paint(c) {
            fillRect(c, DOCK.planks, -18, -70, 36, 110);
            setStroke(c, DOCK.gaps, 2);
            for (let y = -66; y < 40; y += 10) strokeLine(c, [-18, y], [18, y]);
            fillRect(c, DOCK.posts, -22, -70, 6, 14);
            fillRect(c, DOCK.posts, 16, -70, 6, 14);
        }
    }
};

// ------------------------------------------------------------------ Brunnen (Wasser bewegt sich)
const FOUNTAIN = { rim: '#b8b1a3', basin: '#d9d3c5', water: '#5ec3e6', ripple: 'rgba(255,255,255,0.5)', top: '#c9c2b2' };
const RIPPLE = { count: 2, speed: 18, span: 44, gap: 22, min: 4 };

export function drawFountain(c: Context, x: number, y: number, radius: number, time: number): void {
    fillEllipse(c, FOUNTAIN.rim, x, y + 4, radius + 6, (radius + 6) * 0.62);
    fillEllipse(c, FOUNTAIN.basin, x, y, radius + 4, (radius + 4) * 0.6);
    fillEllipse(c, FOUNTAIN.water, x, y, radius - 6, (radius - 6) * 0.58);
    setStroke(c, FOUNTAIN.ripple, 2);
    for (let i = 0; i < RIPPLE.count; i++) {
        const size = ((time * RIPPLE.speed + i * RIPPLE.gap) % RIPPLE.span) + RIPPLE.min;
        c.globalAlpha = 1 - size / (RIPPLE.span + RIPPLE.min);
        ellipse(c, x, y, size, size * 0.58);
        c.stroke();
    }
    c.globalAlpha = 1;
    fillRect(c, FOUNTAIN.basin, x - 6, y - 36, 12, 36);
    fillEllipse(c, FOUNTAIN.top, x, y - 36, 14, 6);
}

// ------------------------------------------------------------------ Flugzeug (parkt, startet ab und zu)
const PLANE = { body: '#ffffff', stripe: '#2f5d8a', wing: '#dfe7ef', tail: '#ff8a3d', windows: '#7fc8f0', cockpit: '#1b2a4a' };
const PLANE_WINDOWS = 7;
export const PLANE_BOX: Box = [-70, -36, 62, 36];

/** lift: 0 = am Boden; je höher, desto weiter weg und blasser liegt der Schatten */
export function drawPlane(c: Context, x: number, y: number, scale = 1, lift = 0): void {
    fillEllipse(c, `rgba(20,30,20,${Math.max(0, 0.25 - lift * 0.15)})`, x + lift * 60, y + 6 + lift * 40, 60 * scale, 10 * scale);
    c.save();
    c.translate(x, y - lift * 60);
    c.scale(scale, scale);
    fillRoundedRect(c, PLANE.body, -60, -12, 120, 22, 11);
    fillRect(c, PLANE.stripe, -50, -2, 100, 4);
    fillPolygon(c, PLANE.wing, [-10, 0], [20, 0], [-6, 34], [-24, 34]);
    fillPolygon(c, PLANE.wing, [-10, -4], [20, -4], [-6, -30], [-24, -30]);
    fillPolygon(c, PLANE.tail, [-60, -10], [-44, -10], [-56, -34], [-66, -34]);
    for (let i = 0; i < PLANE_WINDOWS; i++) fillEllipse(c, PLANE.windows, -30 + i * 10, -5, 2.6, 2.6);
    fillEllipse(c, PLANE.cockpit, 52, -4, 6, 5);
    c.restore();
}

// ------------------------------------------------------------------ Fähnchen neben der Tür: Kapitel entdeckt
const FLAG = { pole: '#f4f1e6', shadow: 'rgba(0,0,0,0.16)', check: '#fff', height: 58, width: 34, cloth: 22, segments: 4, wave: 1.2 };
/** Lage neben der Tür */
export const FLAG_OFFSET = { x: 34, y: 4 };
export const FLAG_BOX: Box = [-6, -FLAG.height - 6, FLAG.width + 6, 8];

export function drawFlag(c: Context, x: number, y: number, color: string, time: number, still: boolean): void {
    const top = y - FLAG.height,
        left = x + 1;
    const wave = (segment: number) => (still ? 0 : Math.sin(time * 5 - segment * 1.4) * FLAG.wave * segment);
    fillEllipse(c, FLAG.shadow, x + 2, y + 1, 9, 3.4);
    setStroke(c, FLAG.pole, 3.4);
    c.lineCap = 'round';
    strokeLine(c, [x, y], [x, top]);
    const edge = Array.from({ length: FLAG.segments + 1 }, (_, i) => [left + (FLAG.width * i) / FLAG.segments, top + 1 + wave(i)] as const);
    fillPolygon(c, color, ...edge, ...edge.map(([edgeX, edgeY]) => [edgeX, edgeY + FLAG.cloth] as const).toReversed());
    const centerX = x + FLAG.width / 2,
        centerY = top + 2 + FLAG.cloth / 2 + wave(2);
    setStroke(c, FLAG.check, 3.2);
    c.lineJoin = 'round';
    strokeLine(c, [centerX - 6, centerY], [centerX - 1.5, centerY + 4.5], [centerX + 7, centerY - 5]);
}
