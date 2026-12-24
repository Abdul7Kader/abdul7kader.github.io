// Tech-Lab
import { DAYS_PER_WEEK } from '#domain/activity-levels.ts';
import { fillRect, fillRoundedRect, roundedRect, setStroke, signText, strokeLine } from '../../../canvas/shapes.ts';
import type { StationLayout } from '../../config/layout.ts';
import { buildingEdges } from '../../geometry.ts';
import { centerX, drawBlock, drawDoor, type BuildingSprite } from './building.ts';

const COLORS = {
    wall: ['#fbfdff', '#e4ecf3'],
    roof: ['#2c3e50', '#1d2b38'],
    stripe: '#2ec4b6',
    screen: '#1b2a3a',
    ledA: '#4cf0a0',
    ledB: '#4cd0ff',
    ledOff: '#2d4357',
    screenGlow: 'rgba(76,240,255,0.25)',
    door: '#2ec4b6',
    signBg: '#132232',
    neon: '#2ef0e0',
    neonText: 'rgba(90,255,235,0.95)',
    dishPole: '#8796a8',
    dish: '#e6edf5'
} as const;
const SCREENS = { count: 6, first: 16, gap: 50, width: 40, height: 46, leds: 4 };

// Leuchtwand auf dem Dach: GitHub-Beitrags-Kacheln der letzten Wochen (signs.activityLevels, Stufen 0–4).
// Die Kacheln werden nach der Nacht-Abdunklung gemalt (glow) – nachts leuchten sie.
const WALL_COLORS = {
    frame: '#24292f',
    panel: '#0d1117',
    text: '#c9d1d9',
    tiles: ['#1f2933', '#0e4429', '#006d32', '#26a641', '#39d353']
} as const;
/** So viele Wochen zeigt die Leuchtwand */
export const ACTIVITY_WEEKS = 18;
const WALL = { weeks: ACTIVITY_WEEKS, cell: 9, gap: 2, padX: 10, padTop: 18, padBottom: 4, right: 18, top: 4 };

function activityWall(s: StationLayout) {
    const width = WALL.weeks * WALL.cell + WALL.padX * 2;
    const height = DAYS_PER_WEEK * WALL.cell + WALL.padTop + WALL.padBottom;
    return { x: s.x + s.width - WALL.right - width, y: buildingEdges(s).roofTop + WALL.top, width, height };
}

/** Linke Kanten der Bildschirme im Schaufenster; vor der Tür bleibt Platz. */
function screenPositions(s: StationLayout): number[] {
    const all = Array.from({ length: SCREENS.count }, (_, index) => s.x + SCREENS.first + index * SCREENS.gap);
    return all.filter((x) => Math.abs(x + SCREENS.width / 2 - centerX(s)) >= 30);
}

export const lab: BuildingSprite = {
    padding: { left: 12, right: 26, top: 34, bottom: 18 },
    paint(c, s, signs) {
        const { facadeTop, roofTop } = buildingEdges(s);
        drawBlock(c, s, COLORS.wall, COLORS.roof);
        fillRect(c, COLORS.stripe, s.x, facadeTop + 6, s.width, 6);
        for (const x of screenPositions(s)) {
            fillRoundedRect(c, COLORS.screen, x, facadeTop + 26, SCREENS.width, SCREENS.height, 4);
            fillRect(c, COLORS.screenGlow, x + 4, facadeTop + 56, 32, 10);
        }
        drawDoor(c, centerX(s), s.base, COLORS.door, 38, 46);
        // Neon-Schild mit Leuchten (einmal vorgerendert statt shadowBlur in jedem Bild)
        c.save();
        c.shadowColor = COLORS.neon;
        c.shadowBlur = 12;
        fillRoundedRect(c, COLORS.signBg, centerX(s) - 50, facadeTop - 26, 100, 30, 8);
        c.restore();
        signText(c, signs.t('world.signs.lab'), centerX(s), facadeTop - 11, 15, COLORS.neonText, 800);
        fillRect(c, COLORS.dishPole, s.x + 57, roofTop + 20, 6, 18);
        const wall = activityWall(s);
        fillRoundedRect(c, WALL_COLORS.panel, wall.x, wall.y, wall.width, wall.height, 8);
        setStroke(c, WALL_COLORS.frame, 3);
        roundedRect(c, wall.x, wall.y, wall.width, wall.height, 8);
        c.stroke();
    },
    glow(c, s, signs) {
        const { x, y, width } = activityWall(s);
        const size = WALL.cell - WALL.gap;
        signText(c, signs.t('world.signs.githubWall', { n: WALL.weeks }), x + width / 2, y + 9.5, 9, WALL_COLORS.text, 800);
        for (let day = 0; day < WALL.weeks * DAYS_PER_WEEK; day++) {
            const week = Math.floor(day / DAYS_PER_WEEK);
            const color = WALL_COLORS.tiles[signs.activityLevels[day] ?? 0] ?? WALL_COLORS.tiles[0];
            fillRoundedRect(c, color, x + WALL.padX + week * WALL.cell, y + WALL.padTop + (day % DAYS_PER_WEEK) * WALL.cell, size, size, 2);
        }
    },
    animation: {
        draw(c, s, time) {
            const { facadeTop, roofTop } = buildingEdges(s);
            screenPositions(s).forEach((x, screen) => {
                for (let led = 0; led < SCREENS.leds; led++) {
                    const isOn = Math.sin(time * (2 + led) + screen * 1.7 + led) > 0.2;
                    const color = led % 2 ? COLORS.ledA : COLORS.ledB;
                    fillRect(c, isOn ? color : COLORS.ledOff, x + 6 + led * 8, facadeTop + 34 + (led % 2) * 12, 5, 3);
                }
            });
            c.save(); // Satellitenschüssel dreht sich langsam hin und her
            c.translate(s.x + 60, roofTop + 14);
            c.rotate(-0.5 + Math.sin(time * 0.6) * 0.3);
            c.fillStyle = COLORS.dish;
            c.beginPath();
            c.ellipse(0, 0, 22, 10, 0, 0, Math.PI);
            c.fill();
            setStroke(c, COLORS.dishPole, 2);
            strokeLine(c, [0, 2], [0, -16]);
            c.restore();
        },
        box: (s) => {
            const { facadeTop, roofTop } = buildingEdges(s);
            return [s.x + 30, roofTop - 6, s.x + s.width - 10, facadeTop + 72];
        }
    }
};
