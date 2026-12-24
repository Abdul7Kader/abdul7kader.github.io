// KI-Videos: Studio mit großem Bildschirm auf dem Dach und Sendemast
import {
    ellipse,
    fillEllipse,
    fillPolygon,
    fillRect,
    fillRoundedRect,
    setStroke,
    strokeLine,
    type Context
} from '../../../canvas/shapes.ts';
import { drawFacade, type QuarterBuilding } from './building.ts';

const MAST = {
    x: 282,
    y: 92,
    guyRopes: [
        [-26, -40],
        [26, -36],
        [0, 44]
    ]
} as const;
const WAVES = { count: 3, speed: 20, gap: 12, reach: 36 };

function drawMast(c: Context): void {
    const { x, y } = MAST;
    setStroke(c, 'rgba(200,205,215,0.8)', 1);
    for (const [dx, dy] of MAST.guyRopes) strokeLine(c, [x, y], [x + dx, y + dy]);
    fillRoundedRect(c, '#c0c6d4', x - 7, y - 7, 14, 14, 2);
    setStroke(c, '#8b93a5', 1.2);
    strokeLine(c, [x - 7, y - 7], [x + 7, y + 7]);
    strokeLine(c, [x + 7, y - 7], [x - 7, y + 7]);
}

export const studio: QuarterBuilding = {
    footprint: { x: 34, y: 30, width: 210, height: 134 },
    paint(c) {
        fillRect(c, '#2a2f4f', 34, 30, 210, 110);
        setStroke(c, 'rgba(255,255,255,0.06)', 1);
        for (let x = 48; x < 244; x += 14) strokeLine(c, [x, 30], [x, 140]);
        fillRoundedRect(c, '#0b1020', 60, 44, 158, 70, 6);
        for (const x of [48, 230]) {
            fillEllipse(c, '#d1d5db', x, 126, 8, 8);
            fillEllipse(c, '#9ca3af', x, 126, 3, 3);
        }
        drawFacade(c, { x: 34, y: 140, width: 210, height: 24 }, { wall: '#353b63', door: '#1b1f36', window: '#7b5cff' });
        drawMast(c);
        fillEllipse(c, '#374151', 70, 198, 9, 9); // Kamera für Außendrehs
        fillRoundedRect(c, '#111827', 64, 192, 16, 10, 2);
        fillEllipse(c, '#fde68a', 110, 204, 7, 7);
    },
    lights(c, time) {
        const screen = c.createLinearGradient(60, 0, 218, 0);
        screen.addColorStop(0, '#7b5cff');
        screen.addColorStop(1, '#ff4f6d');
        fillRoundedRect(c, screen, 64, 48, 150, 62, 4);
        fillPolygon(c, '#fff', [130, 64], [152, 79], [130, 94]);
        if (Math.sin(time * 4) > 0) fillEllipse(c, '#ff3b3b', 206, 56, 4, 4); // Aufnahme läuft
        setStroke(c, 'rgba(160,130,255,0.75)', 1.6);
        for (let wave = 0; wave < WAVES.count; wave++) {
            const radius = 10 + ((time * WAVES.speed + wave * WAVES.gap) % WAVES.reach);
            c.globalAlpha = 1 - radius / (WAVES.reach + 10);
            ellipse(c, MAST.x, MAST.y, radius, radius);
            c.stroke();
        }
        c.globalAlpha = 1;
        fillEllipse(c, '#ff4d4d', MAST.x, MAST.y, 3, 3);
    }
};
