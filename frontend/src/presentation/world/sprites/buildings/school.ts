// Campus (Bildungsweg)
import { TAU } from '#domain/math.ts';
import { ellipse, fillEllipse, fillPolygon, fillRect, setStroke, strokeLine, type Context } from '../../../canvas/shapes.ts';
import { buildingEdges } from '../../geometry.ts';
import { centerX, drawBlock, drawDoor, drawWavingCloth, drawWindows, type BuildingSprite } from './building.ts';

const COLORS = {
    wall: ['#f4ece0', '#e2d5c1'],
    roof: ['#b5523b', '#94402c'],
    window: '#86c3e6',
    column: '#ffffff',
    gable: '#efe6d8',
    gableLine: '#cbbba3',
    door: '#6b3d2a',
    clock: '#fff',
    hands: '#333',
    pole: '#666',
    flag: '#2a9d8f'
} as const;
const CLOCK = { belowRoof: 36, radius: 20, hourHand: 10, minuteHand: 15 };

/** Die Turmuhr zeigt die echte Uhrzeit. */
function drawClockHands(c: Context, x: number, y: number): void {
    const now = new Date();
    const hours = (now.getHours() % 12) + now.getMinutes() / 60;
    const hand = (turn: number, length: number) => {
        const angle = turn * TAU - Math.PI / 2;
        strokeLine(c, [x, y], [x + Math.cos(angle) * length, y + Math.sin(angle) * length]);
    };
    setStroke(c, COLORS.hands, 2);
    hand(hours / 12, CLOCK.hourHand);
    hand(now.getMinutes() / 60, CLOCK.minuteHand);
}

export const school: BuildingSprite = {
    padding: { left: 12, right: 26, top: 158, bottom: 18 },
    paint(c, s) {
        const { facadeTop, roofTop } = buildingEdges(s);
        drawBlock(c, s, COLORS.wall, COLORS.roof);
        drawWindows(c, { x: s.x + 14, y: facadeTop + 18, width: 120, height: 70, columns: 3, rows: 2 }, COLORS.window);
        drawWindows(c, { x: s.x + s.width - 134, y: facadeTop + 18, width: 120, height: 70, columns: 3, rows: 2 }, COLORS.window);
        const cx = centerX(s);
        c.fillStyle = COLORS.column;
        for (let i = -2; i <= 1; i++) c.fillRect(cx + i * 26 + 6, facadeTop + 30, 10, s.height - 38);
        fillPolygon(c, COLORS.gable, [cx - 70, facadeTop + 30], [cx + 70, facadeTop + 30], [cx, facadeTop - 4]);
        setStroke(c, COLORS.gableLine, 2);
        c.stroke();
        drawDoor(c, cx, s.base, COLORS.door, 36, 46);
        fillRect(c, COLORS.gable, cx - 32, roofTop - 70, 64, 90); // Uhrturm
        fillPolygon(c, COLORS.roof[0], [cx - 40, roofTop - 70], [cx + 40, roofTop - 70], [cx, roofTop - 112]);
        fillEllipse(c, COLORS.clock, cx, roofTop - CLOCK.belowRoof, CLOCK.radius, CLOCK.radius);
        setStroke(c, COLORS.hands, 2);
        ellipse(c, cx, roofTop - CLOCK.belowRoof, CLOCK.radius, CLOCK.radius);
        c.stroke();
        c.strokeStyle = COLORS.pole;
        strokeLine(c, [cx, roofTop - 112], [cx, roofTop - 146]);
    },
    animation: {
        draw(c, s, time) {
            const { roofTop } = buildingEdges(s);
            const cx = centerX(s);
            drawClockHands(c, cx, roofTop - CLOCK.belowRoof);
            drawWavingCloth(c, COLORS.flag, cx, roofTop - 146, 28, Math.sin(time * 4) * 3);
        },
        box: (s) => {
            const { roofTop } = buildingEdges(s);
            const cx = centerX(s);
            return [cx - 22, roofTop - 152, cx + 32, roofTop - 14];
        }
    }
};
