// Drive Pluz: Fahrschule mit Übungsplatz, Hütchen und Fahrschulauto
import { fillEllipse, fillRect, fillRoundedRect, roundedRect, setStroke, type Context } from '../../../canvas/shapes.ts';
import { drawCar, drawFacade, drawRoofSign, GLASS, type QuarterBuilding } from './building.ts';

const CONES = [
    [186, 34],
    [292, 34],
    [239, 118],
    [186, 200],
    [292, 200]
] as const;
const CAR_COLOR = '#f8fafc';
const LAP = { x: 239, y: 118, radiusX: 43, radiusY: 72, speed: 0.6 };

function drawCones(c: Context): void {
    for (const [x, y] of CONES) {
        fillEllipse(c, '#ff7a1a', x, y, 5, 5);
        fillEllipse(c, '#fff', x, y, 2, 2);
    }
}

function drawCourse(c: Context): void {
    fillRoundedRect(c, '#6b7280', 170, 20, 138, 196, 10);
    setStroke(c, 'rgba(255,255,255,0.85)', 2);
    c.setLineDash([10, 8]);
    roundedRect(c, 196, 46, 86, 144, 30);
    c.stroke();
    c.setLineDash([]);
    setStroke(c, '#facc15', 2);
    c.strokeRect(178, 186, 40, 22);
}

export const drivingSchool: QuarterBuilding = {
    footprint: { x: 24, y: 28, width: 128, height: 116 },
    paint(c, t) {
        fillRect(c, '#e5e7eb', 24, 28, 128, 92);
        fillRect(c, '#cbd5e1', 24, 28, 128, 8);
        drawRoofSign(c, t('projects.signs.drivingSchool'), 88, 68, 10, '#1d4ed8', '#ffffff');
        drawFacade(c, { x: 24, y: 120, width: 128, height: 24 }, { wall: '#f8fafc', door: '#1e3a8a', window: GLASS });
        drawCourse(c);
        drawCones(c);
    },
    animate(c, time) {
        const angle = time * LAP.speed;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        drawCar(
            c,
            LAP.x + cos * LAP.radiusX,
            LAP.y + sin * LAP.radiusY,
            Math.atan2(LAP.radiusY * cos, -LAP.radiusX * sin),
            CAR_COLOR,
            true
        );
    },
    prepare(c) {
        drawCones(c);
        drawCar(c, 238, 196, 0, CAR_COLOR, true);
    }
};
