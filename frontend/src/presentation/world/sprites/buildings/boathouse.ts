// Bootshaus (Freizeit & Ehrenamt)
import { ellipse, fillEllipse, fillPolygon, fillRect, setStroke, strokeLine } from '../../../canvas/shapes.ts';
import { buildingEdges } from '../../geometry.ts';
import { centerX, drawDoor, drawWindows, groundShadow, type BuildingSprite } from './building.ts';

const COLORS = {
    wood: '#b8814f',
    plank: 'rgba(90,50,20,0.35)',
    roof: '#6b4a2f',
    door: '#5a3b22',
    window: '#9ad6ee',
    boards: ['#2ec4b6', '#ff8a3d', '#ffca3a'],
    buoy: '#e63946'
} as const;
export const boathouse: BuildingSprite = {
    padding: { left: 18, right: 26, top: 14, bottom: 18 },
    paint(c, s) {
        const { facadeTop, roofTop } = buildingEdges(s);
        groundShadow(c, s);
        fillRect(c, COLORS.wood, s.x, facadeTop, s.width, s.height);
        setStroke(c, COLORS.plank, 2);
        for (let y = facadeTop + 10; y < s.base; y += 12) {
            strokeLine(c, [s.x, y], [s.x + s.width, y]);
        }
        fillPolygon(
            c,
            COLORS.roof,
            [s.x - 14, facadeTop + 4],
            [s.x + s.width + 14, facadeTop + 4],
            [s.x + s.width - 30, roofTop],
            [s.x + 30, roofTop]
        );
        fillRect(c, 'rgba(255,255,255,0.12)', s.x + 30, roofTop, s.width - 60, 6);
        drawDoor(c, centerX(s), s.base, COLORS.door, 50, 48);
        drawWindows(c, { x: s.x + 16, y: facadeTop + 16, width: 60, height: 30, columns: 2, rows: 1 }, COLORS.window);
        COLORS.boards.forEach((col, i) => {
            c.save();
            c.translate(s.x + s.width - 60 + i * 16, s.base - 34);
            c.rotate(0.12);
            fillEllipse(c, col, 0, 0, 6, 34);
            fillRect(c, 'rgba(255,255,255,0.4)', -1, -28, 2, 56);
            c.restore();
        });
        setStroke(c, COLORS.buoy, 6);
        ellipse(c, s.x + 100, facadeTop + 30, 12, 12);
        c.stroke();
        c.strokeStyle = '#fff';
        c.setLineDash([6, 7]);
        ellipse(c, s.x + 100, facadeTop + 30, 12, 12);
        c.stroke();
        c.setLineDash([]);
    }
};
