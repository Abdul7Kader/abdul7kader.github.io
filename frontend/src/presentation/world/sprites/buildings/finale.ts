// Finale („Ihr Unternehmen“)
import { fillPolygon, fillRoundedRect, FONT, setStroke, signText, strokeLine, type Context } from '../../../canvas/shapes.ts';
import type { StationLayout } from '../../config/layout.ts';
import { buildingEdges } from '../../geometry.ts';
import { centerX, drawBlock, drawDoor, drawWavingCloth, linearGradient, type BuildingSprite } from './building.ts';

const COLORS = {
    wall: ['#fffaf0', '#f1e6cf'],
    roof: ['#f4f6f8', '#d7dde4'],
    glass: ['#a8dcf5', '#d9f1ff', '#7fc0e6'],
    carpet: '#d62839',
    door: '#d4a017',
    signBg: '#1b2a4a',
    signText: '#ffd36b',
    signGlow: 'rgba(255,200,60,0.85)',
    pole: '#777',
    flags: ['#ff8a3d', '#2ec4b6']
} as const;
const SIGN = { minWidth: 150, height: 36, fontSize: 18, padding: 20 };

/** Schild mit dem Firmennamen des Besuchers */
function paintSign(c: Context, x: number, top: number, text: string): void {
    c.font = `800 ${SIGN.fontSize}px ${FONT}`;
    const width = Math.max(SIGN.minWidth, c.measureText(text).width + SIGN.padding * 2);
    c.save();
    c.shadowColor = COLORS.signGlow;
    c.shadowBlur = 16;
    fillRoundedRect(c, COLORS.signBg, x - width / 2, top, width, SIGN.height, 10);
    c.restore();
    signText(c, text, x, top + SIGN.height / 2, SIGN.fontSize, COLORS.signText, 800);
}

const flagPoles = (s: StationLayout) => [s.x + 10, s.x + s.width - 10];

export const finale: BuildingSprite = {
    padding: { left: 70, right: 70, top: 48, bottom: 52 },
    paint(c, s, signs) {
        const { facadeTop, roofTop } = buildingEdges(s);
        drawBlock(c, s, COLORS.wall, COLORS.roof);
        const glass = linearGradient(c, [s.x, facadeTop], [s.x + s.width, s.base], COLORS.glass);
        fillRoundedRect(c, glass, s.x + 20, facadeTop + 20, s.width - 40, s.height - 34, 6);
        setStroke(c, 'rgba(255,255,255,0.9)', 2);
        for (let i = 1; i < 8; i++) {
            const x = s.x + 20 + (i * (s.width - 40)) / 8;
            strokeLine(c, [x, facadeTop + 20], [x, s.base - 14]);
        }
        strokeLine(c, [s.x + 20, facadeTop + 64], [s.x + s.width - 20, facadeTop + 64]);
        fillPolygon(
            c,
            COLORS.carpet,
            [centerX(s) - 20, s.base],
            [centerX(s) + 20, s.base],
            [centerX(s) + 30, s.base + 46],
            [centerX(s) - 30, s.base + 46]
        );
        drawDoor(c, centerX(s), s.base, COLORS.door, 44, 50);
        paintSign(c, centerX(s), roofTop - 6, signs.company || signs.t('world.signs.yourCompany'));
        setStroke(c, COLORS.pole, 2);
        for (const x of flagPoles(s)) strokeLine(c, [x, s.base + 30], [x, roofTop - 40]);
    },
    animation: {
        draw(c, s, time) {
            const { roofTop } = buildingEdges(s);
            flagPoles(s).forEach((x, index) => {
                drawWavingCloth(c, COLORS.flags[index % 2 ? 1 : 0], x, roofTop - 40, 30, Math.sin(time * 4 + index) * 3);
            });
        },
        box: (s) => {
            const { roofTop } = buildingEdges(s);
            return [s.x + 6, roofTop - 46, s.x + s.width + 24, roofTop - 18];
        }
    }
};
