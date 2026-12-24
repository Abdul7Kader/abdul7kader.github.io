// Flughafen (Ankunft & Reisen)
import { fillEllipse, fillPolygon, fillRect, fillRoundedRect, setStroke, signText, strokeLine } from '../../../canvas/shapes.ts';
import { buildingEdges } from '../../geometry.ts';
import { blink, centerX, drawBlock, drawDoor, linearGradient, type BuildingSprite } from './building.ts';

const COLORS = {
    wall: ['#f3f6fa', '#d7dee8'],
    roof: ['#8ea2b8', '#6c8097'],
    glass: ['#7fc8f0', '#3f8fc7'],
    door: '#2f5d8a',
    tower: '#e8edf3',
    towerShade: '#c9d3df',
    cab: '#2b4c6f',
    cabGlass: '#86d4ff',
    light: '#ff4d4d',
    lightGlow: 'rgba(255,80,80,0.35)',
    sign: '#2f5d8a',
    pole: '#777',
    sock: '#ff7a2f'
} as const;
/** Abstand des Kontrollturms von der rechten Kante */
const TOWER_FROM_RIGHT = 64;

export const airport: BuildingSprite = {
    padding: { left: 28, right: 12, top: 186, bottom: 18 },
    paint(c, s, signs) {
        const { facadeTop, roofTop } = buildingEdges(s);
        drawBlock(c, s, COLORS.wall, COLORS.roof);
        fillRoundedRect(
            c,
            linearGradient(c, [0, facadeTop + 18], [0, facadeTop + 62], COLORS.glass),
            s.x + 14,
            facadeTop + 18,
            s.width - 28,
            42,
            4
        );
        setStroke(c, 'rgba(255,255,255,0.6)', 2);
        for (let i = 1; i < 10; i++) {
            const x = s.x + 14 + (i * (s.width - 28)) / 10;
            strokeLine(c, [x, facadeTop + 18], [x, facadeTop + 60]);
        }
        drawDoor(c, centerX(s), s.base, COLORS.door, 44, 40);
        fillRect(c, COLORS.roof[1], s.x + 40, roofTop + 20, 34, 22);
        fillRect(c, COLORS.roof[1], s.x + 90, roofTop + 30, 24, 16);
        const towerX = s.x + s.width - TOWER_FROM_RIGHT;
        fillRect(c, COLORS.tower, towerX, roofTop - 120, 30, 150);
        fillRect(c, COLORS.towerShade, towerX + 20, roofTop - 120, 10, 150);
        fillRoundedRect(c, COLORS.cab, towerX - 12, roofTop - 150, 54, 32, 6);
        fillRoundedRect(c, COLORS.cabGlass, towerX - 8, roofTop - 145, 46, 20, 4);
        fillEllipse(c, COLORS.light, towerX + 15, roofTop - 158, 4, 4);
        fillRoundedRect(c, COLORS.sign, s.x + 60, facadeTop - 2, 140, 20, 6);
        signText(c, signs.t('world.signs.arrival'), s.x + 130, facadeTop + 8, 11);
        setStroke(c, COLORS.pole, 2);
        strokeLine(c, [s.x - 20, s.base], [s.x - 20, s.base - 60]);
    },
    animation: {
        draw(c, s, time) {
            const { roofTop } = buildingEdges(s);
            const towerX = s.x + s.width - TOWER_FROM_RIGHT;
            if (blink(time, 4)) {
                fillEllipse(c, COLORS.lightGlow, towerX + 15, roofTop - 158, 10, 10);
            }
            const flutter = Math.sin(time * 3) * 3;
            fillPolygon(
                c,
                COLORS.sock,
                [s.x - 20, s.base - 60],
                [s.x + 6, s.base - 56 + flutter],
                [s.x + 6, s.base - 48 + flutter],
                [s.x - 20, s.base - 50]
            );
        },
        box: (s) => {
            const { roofTop } = buildingEdges(s);
            return [s.x - 22, roofTop - 170, s.x + s.width, s.base];
        }
    }
};
