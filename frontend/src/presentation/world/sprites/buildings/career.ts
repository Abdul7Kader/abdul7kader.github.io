// Business-Viertel (drei Türme)
import {
    fillEllipse,
    fillPolygon,
    fillRect,
    fillRoundedRect,
    setStroke,
    signText,
    strokeLine,
    type Context
} from '../../../canvas/shapes.ts';
import type { StationLayout } from '../../config/layout.ts';
import {
    blink,
    centerX,
    drawDoor,
    drawWindowLights,
    drawWindows,
    groundShadow,
    linearGradient,
    type BuildingSprite,
    type WindowGrid
} from './building.ts';

const COLORS = {
    glassSide: ['#5b8fcc', '#3f6fae'],
    glassMain: ['#4b7fc0', '#2f5d99'],
    window: 'rgba(170,215,255,0.85)',
    roofSide: '#2a4d7d',
    roofMain: '#1f3f6a',
    cornice: '#16304f',
    lobby: '#e9eef5',
    lobbyRoof: '#1f3f6a',
    door: '#2a4d7d',
    antenna: '#ccc',
    lightOn: '#ff4d4d',
    lightOff: '#992222',
    reflection: 'rgba(255,255,255,0.12)',
    roofLight: 'rgba(255,255,255,0.15)'
} as const;

interface Tower {
    offset: number;
    width: number;
    height: number;
}
const MAIN_TOWER: Tower = { offset: 118, width: 124, height: 250 };
const TOWERS: readonly Tower[] = [{ offset: 0, width: 110, height: 190 }, MAIN_TOWER, { offset: 250, width: 110, height: 160 }];
const ANTENNA_HEIGHT = 34;
const FLOOR_HEIGHT = 26;

const windowGrid = (s: StationLayout, { offset, width, height }: Tower): WindowGrid => ({
    x: s.x + offset + 6,
    y: s.base - height + 8,
    width: width - 12,
    height: height - 30,
    columns: 4,
    rows: Math.floor(height / FLOOR_HEIGHT)
});

function paintTower(c: Context, s: StationLayout, tower: Tower): void {
    const { width, height } = tower;
    const isMain = tower === MAIN_TOWER;
    const x = s.x + tower.offset;
    const facadeTop = s.base - height;
    const roofTop = facadeTop - s.depth;
    fillRect(c, linearGradient(c, [x, 0], [x + width, 0], isMain ? COLORS.glassMain : COLORS.glassSide), x, facadeTop, width, height);
    drawWindows(c, windowGrid(s, tower), COLORS.window);
    const reflectionBottom = facadeTop + height * 0.6;
    fillPolygon(
        c,
        COLORS.reflection,
        [x + width * 0.2, facadeTop],
        [x + width * 0.45, facadeTop],
        [x + width * 0.1, reflectionBottom],
        [x, reflectionBottom]
    );
    fillRoundedRect(c, isMain ? COLORS.roofMain : COLORS.roofSide, x - 4, roofTop, width + 8, s.depth, 5);
    fillRect(c, COLORS.roofLight, x, roofTop + 4, width, 4);
    fillRect(c, COLORS.cornice, x - 4, facadeTop - 6, width + 8, 8);
    if (!isMain) return;
    setStroke(c, COLORS.antenna, 2);
    strokeLine(c, [x + width / 2, roofTop], [x + width / 2, roofTop - ANTENNA_HEIGHT]);
}

export const career: BuildingSprite = {
    padding: { left: 6, right: 26, top: 118, bottom: 18 },
    paint(c, s, signs) {
        groundShadow(c, s);
        for (const tower of TOWERS) paintTower(c, s, tower);
        fillRect(c, COLORS.lobby, s.x + 100, s.base - 50, 160, 50);
        fillRect(c, COLORS.lobbyRoof, s.x + 96, s.base - 56, 168, 10);
        drawDoor(c, centerX(s), s.base, COLORS.door, 50, 38);
        signText(c, signs.t('world.signs.career'), centerX(s), s.base - 51, 8);
    },
    animation: {
        draw(c, s, time) {
            const { offset, width, height } = MAIN_TOWER;
            const antennaTop = s.base - height - s.depth - ANTENNA_HEIGHT;
            TOWERS.forEach((tower, index) => drawWindowLights(c, windowGrid(s, tower), time + index));
            fillEllipse(c, blink(time, 3) ? COLORS.lightOn : COLORS.lightOff, s.x + offset + width / 2, antennaTop - 2, 3.5, 3.5);
        },
        box: (s) => [s.x, s.base - MAIN_TOWER.height - s.depth - ANTENNA_HEIGHT - 8, s.x + s.width, s.base - 30]
    }
};
