// Projekt-Baustelle (Kran bewegt sich)
import {
    fillPolygon,
    fillRect,
    fillRoundedRect,
    roundedRect,
    setStroke,
    signText,
    strokeLine,
    type Coordinates
} from '../../../canvas/shapes.ts';
import { buildingEdges } from '../../geometry.ts';
import { centerX, drawWindows, groundShadow, type BuildingSprite } from './building.ts';

const COLORS = {
    sand: '#c9b48a',
    concrete: '#b9b2a6',
    concreteTop: '#a9a196',
    window: '#55606b',
    scaffold: '#c76b1f',
    plank: '#8a6a43',
    crates: ['#ff8a3d', '#2ec4b6', '#ffca3a', '#6a4c93'],
    cone: '#ff7a1a',
    sign: '#ffca3a',
    signText: '#222',
    crane: '#f2b705',
    craneDark: '#c99400',
    craneLight: '#ffd23f',
    counterweight: '#6b7280',
    cab: '#555',
    cabGlass: '#9fd4f5',
    cable: '#444',
    trolley: '#374151',
    load: '#ff8a3d',
    stays: 'rgba(60,60,60,0.55)'
} as const;
const BUILT_SHARE = 0.62; // Anteil des Grundstücks mit Rohbau
const CRANE = { fromRight: 40, height: 150, jibBase: 110, jibMin: 110, jibMax: 190, jibStatic: 160, counter: 56, stayHeight: 34 };
/** Hütchen vor dem Bauzaun, relativ zur linken unteren Ecke */
const CONES: readonly Coordinates[] = [
    [40, 16],
    [120, 18],
    [200, 14]
];

export const construction: BuildingSprite = {
    padding: { left: 14, right: 26, top: 14, bottom: 24 },
    paint(c, s, signs) {
        const { facadeTop, roofTop } = buildingEdges(s);
        const builtWidth = s.width * BUILT_SHARE;
        groundShadow(c, s);
        fillRoundedRect(c, COLORS.sand, s.x - 10, roofTop + 20, s.width + 20, s.depth + s.height - 10, 10);
        fillRect(c, COLORS.concrete, s.x, facadeTop + 20, builtWidth, s.height - 20);
        fillRect(c, COLORS.concreteTop, s.x, facadeTop + 20, builtWidth, 8);
        drawWindows(c, { x: s.x + 10, y: facadeTop + 32, width: builtWidth - 20, height: 30, columns: 4, rows: 1 }, COLORS.window);
        setStroke(c, COLORS.scaffold, 3);
        for (let i = 0; i <= 5; i++) {
            const x = s.x + (i * builtWidth) / 5;
            strokeLine(c, [x, s.base], [x, facadeTop - 30]);
        }
        for (let j = 0; j < 3; j++) {
            const y = facadeTop - 30 + j * 40;
            strokeLine(c, [s.x, y], [s.x + builtWidth, y]);
        }
        fillRect(c, COLORS.plank, s.x - 4, facadeTop - 34, builtWidth + 8, 6);
        COLORS.crates.forEach((col, i) => {
            fillRoundedRect(c, col, s.x + s.width * 0.68 + (i % 2) * 44, s.base - 22 - Math.floor(i / 2) * 20, 40, 18, 3);
        });
        for (const [dx, dy] of CONES) {
            const x = s.x + dx;
            const y = s.base + dy;
            fillPolygon(c, COLORS.cone, [x - 7, y], [x + 7, y], [x, y - 18]);
            fillRect(c, '#fff', x - 4, y - 10, 8, 3);
        }
        fillRoundedRect(c, COLORS.sign, centerX(s) - 70, s.base - 30, 72, 22, 4);
        setStroke(c, COLORS.signText, 2);
        roundedRect(c, centerX(s) - 70, s.base - 30, 72, 22, 4);
        c.stroke();
        signText(c, signs.t('world.signs.projects'), centerX(s) - 34, s.base - 19, 10, COLORS.signText, 800);
    },
    // Kran: Mast fest, Ausleger fährt teleskopartig aus und ein, Laufkatze und Haken hängen am Ausleger
    animation: {
        draw(c, s, time, still) {
            const { roofTop } = buildingEdges(s);
            const mastX = s.x + s.width - CRANE.fromRight;
            const mastTop = roofTop - CRANE.height;
            const jibY = mastTop - 4;
            setStroke(c, COLORS.crane, 4);
            for (const side of [-8, 8]) strokeLine(c, [mastX + side, s.base - 30], [mastX + side, mastTop]);
            c.lineWidth = 2;
            for (let y = s.base - 30; y > mastTop; y -= 18) {
                strokeLine(c, [mastX - 8, y], [mastX + 8, y - 18]);
            }
            const jibLength = still
                ? CRANE.jibStatic
                : (CRANE.jibMin + CRANE.jibMax) / 2 + (Math.sin(time * 0.35) * (CRANE.jibMax - CRANE.jibMin)) / 2;
            c.lineCap = 'butt';
            setStroke(c, COLORS.crane, 6);
            strokeLine(c, [mastX, jibY], [mastX + CRANE.counter, jibY]);
            fillRoundedRect(c, COLORS.counterweight, mastX + CRANE.counter - 22, jibY + 3, 22, 16, 2);
            c.lineWidth = 7;
            strokeLine(c, [mastX, jibY], [mastX - CRANE.jibBase, jibY]);
            setStroke(c, COLORS.craneDark, 1.2);
            for (let k = 0; k < CRANE.jibBase - 8; k += 12) {
                strokeLine(c, [mastX - k, jibY - 3], [mastX - k - 12, jibY + 3]);
            }
            setStroke(c, COLORS.craneLight, 4.5);
            strokeLine(c, [mastX - CRANE.jibBase + 14, jibY], [mastX - jibLength, jibY]);
            fillRect(c, COLORS.craneDark, mastX - jibLength - 3, jibY - 4, 5, 8);
            setStroke(c, COLORS.stays, 1);
            strokeLine(
                c,
                [mastX - CRANE.jibBase * 0.95, jibY - 2],
                [mastX, jibY - CRANE.stayHeight],
                [mastX + CRANE.counter - 6, jibY - 2]
            );
            setStroke(c, COLORS.crane, 3);
            strokeLine(c, [mastX, jibY], [mastX, jibY - CRANE.stayHeight - 2]);
            fillRoundedRect(c, COLORS.cab, mastX - 12, mastTop - 22, 24, 18, 3);
            fillRoundedRect(c, COLORS.cabGlass, mastX - 9, mastTop - 19, 10, 8, 2);
            const trolleyX = mastX - jibLength + 12 + (jibLength - 40) * (0.15 + 0.1 * Math.sin(time * 0.6));
            const cableTop = jibY + 4;
            fillRoundedRect(c, COLORS.trolley, trolleyX - 7, jibY + 1, 14, 6, 2);
            const drop = 64 + Math.sin(time * 0.9) * 8;
            setStroke(c, COLORS.cable, 1.5);
            strokeLine(c, [trolleyX, cableTop], [trolleyX, cableTop + drop]);
            fillRoundedRect(c, COLORS.load, trolleyX - 16, cableTop + drop, 32, 16, 3);
        },
        box: (s) => {
            const { roofTop } = buildingEdges(s);
            const mastX = s.x + s.width - CRANE.fromRight;
            return [mastX - CRANE.jibMax - 20, roofTop - CRANE.height - 44, mastX + CRANE.counter + 6, s.base];
        }
    }
};
