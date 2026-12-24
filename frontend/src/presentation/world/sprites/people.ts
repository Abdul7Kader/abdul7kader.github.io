// Figuren: Bewohner, Spielfigur (Abdul mit Brille und Bart) und Roboter-Begleiter „Bit“.
// Von vorn symmetrisch, seitlich in Dreiviertel-Ansicht (immer zwei Augen), von hinten ohne Gesicht.
import {
    ellipse,
    fillEllipse,
    fillPolygon,
    fillRoundedRect,
    roundedRect,
    setStroke,
    strokeLine,
    type Context
} from '../../canvas/shapes.ts';
import type { PersonLook } from '../config/palette.ts';
import type { Box } from '../geometry.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';
export interface Person {
    look: PersonLook;
    dir: Direction;
    moving: boolean;
    /** Phase der Schrittbewegung */
    walk: number;
}

const COLORS = {
    shadow: 'rgba(25,45,20,0.25)',
    shoe: '#1b1b1f',
    eye: '#1c1c1c',
    eyeShine: 'rgba(255,255,255,0.9)',
    glasses: '#26262b',
    mouth: '#6b3b2a',
    smileInBeard: '#fff',
    collar: '#ffffff',
    hairShine: 'rgba(255,255,255,0.12)'
};
const HEAD = { radius: 13.5, aboveFeet: 50 };
const STEP = { swing: 4, bob: 1.6, idleBob: 0.4 };
const BEARD_ALPHA = 0.85;
const LENS = { padding: 2.1, radiusY: 3.4 };
/** seltenes Blinzeln */
const BLINK = { speed: 1.3, threshold: 0.985, eyelid: 0.25 };

type Side = -1 | 0 | 1;
const sideOf = (dir: Direction): Side => (dir === 'left' ? -1 : dir === 'right' ? 1 : 0);

/** Seite, von der aus Abdul schaut, bestimmt Lage und Größe der Augen: das zur Kamera ist größer. */
function eyePositions(faceX: number, side: Side) {
    if (side === 0)
        return [
            { x: faceX - 4.6, rx: 1.9, ry: 2.2 },
            { x: faceX + 4.6, rx: 1.9, ry: 2.2 }
        ] as const;
    return [
        { x: faceX - side * 2.4, rx: 1.9, ry: 2.2 },
        { x: faceX + side * 5, rx: 1.4, ry: 2.1 }
    ] as const;
}

function drawBody(c: Context, x: number, y: number, look: PersonLook, swing: number): void {
    const leftLeg = 14 + swing / 2,
        rightLeg = 14 - swing / 2;
    fillRoundedRect(c, look.pants, x - 7, y - 15, 6, leftLeg, 2);
    fillRoundedRect(c, look.pants, x + 1, y - 15, 6, rightLeg, 2);
    fillRoundedRect(c, COLORS.shoe, x - 8, y - 18 + leftLeg, 8, 4, 2);
    fillRoundedRect(c, COLORS.shoe, x, y - 18 + rightLeg, 8, 4, 2);
    fillRoundedRect(c, look.jacket, x - 15, y - 34 + swing / 2, 6, 16, 3);
    fillRoundedRect(c, look.jacket, x + 9, y - 34 - swing / 2, 6, 16, 3);
    fillEllipse(c, look.skin, x - 12, y - 17 + swing / 2, 3, 3);
    fillEllipse(c, look.skin, x + 12, y - 17 - swing / 2, 3, 3);
    fillRoundedRect(c, look.jacket, x - 11, y - 37, 22, 24, 7);
}

/** Hemd; mit Anzug dazu Revers und Kragen */
function drawShirt(c: Context, x: number, y: number, look: PersonLook): void {
    fillPolygon(c, look.shirt, [x - 5, y - 37], [x + 5, y - 37], [x, y - 26]);
    if (!look.lapel) return;
    for (const side of [-1, 1]) {
        fillPolygon(c, look.lapel, [x + side * 6, y - 37], [x + side, y - 26], [x + side * 9, y - 31]);
        fillPolygon(c, COLORS.collar, [x + side * 5, y - 38], [x, y - 34], [x + side * 2, y - 39]);
    }
}

function drawHair(c: Context, x: number, y: number, look: PersonLook, side: Side): void {
    c.fillStyle = look.hair;
    c.beginPath();
    c.arc(x, y - 1, 14, Math.PI * 1.02, Math.PI * 1.98);
    c.closePath();
    c.fill();
    fillRoundedRect(c, look.hair, x - 14, y - 6, 4, 7, 2);
    fillRoundedRect(c, look.hair, x + 10, y - 6, 4, 7, 2);
    if (!look.lapel) return; // Volumen, seitlich gekämmt
    fillEllipse(c, look.hair, x + 2 + side * 2, y - 12, 12, 6, -0.15);
    fillEllipse(c, COLORS.hairShine, x + 4 + side * 2, y - 14, 6, 2, -0.2);
}

function drawBeard(c: Context, x: number, y: number, color: string): void {
    c.fillStyle = color;
    c.globalAlpha = BEARD_ALPHA;
    c.beginPath();
    c.arc(x, y - 1, 12.6, 0.12 * Math.PI, 0.88 * Math.PI);
    c.lineTo(x - 9, y + 3);
    c.quadraticCurveTo(x, y + 1, x + 9, y + 3);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
}

function drawGlasses(c: Context, eyes: ReturnType<typeof eyePositions>, y: number, headX: number, side: Side): void {
    setStroke(c, COLORS.glasses, 1.3);
    for (const eye of eyes) {
        ellipse(c, eye.x, y, eye.rx + LENS.padding, LENS.radiusY);
        c.stroke();
    }
    const [near, far] = eyes;
    const [left, right] = near.x < far.x ? [near, far] : [far, near];
    strokeLine(c, [left.x + left.rx + LENS.padding, y - 0.4], [right.x - right.rx - LENS.padding, y - 0.4]);
    if (side !== 0) strokeLine(c, [near.x - side * (near.rx + LENS.padding), y - 0.6], [headX - side * 10, y - 1.6]); // Bügel
}

function drawFace(c: Context, headX: number, headY: number, look: PersonLook, side: Side, blinking: boolean): void {
    const faceX = headX + side * 4,
        eyeY = headY - 2;
    const eyes = eyePositions(faceX, side);
    if (look.beard) drawBeard(c, faceX, headY, look.beard);
    if (look.lapel) {
        // Augenbrauen
        setStroke(c, look.hair, 1.8);
        c.lineCap = 'round';
        for (const { x, rx } of eyes) strokeLine(c, [x - rx * 1.6, eyeY - 5.2], [x + rx * 1.6, eyeY - 5.6]);
    }
    for (const { x, rx, ry } of eyes) {
        fillEllipse(c, COLORS.eye, x, eyeY, rx, blinking ? ry * BLINK.eyelid : ry);
        if (!blinking) fillEllipse(c, COLORS.eyeShine, x + 0.6, eyeY - 0.8, 0.6, 0.6);
    }
    if (look.glasses) drawGlasses(c, eyes, eyeY, headX, side);
    setStroke(c, look.beard ? COLORS.smileInBeard : COLORS.mouth, 1.4);
    c.beginPath();
    c.arc(faceX + side * 1.2, headY + 3, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
}

/** Person am Fußpunkt (x, y) zeichnen; time = Weltzeit in Sekunden */
export function drawPerson(c: Context, x: number, y: number, { look, dir, moving, walk }: Person, time: number): void {
    const swing = moving ? Math.sin(walk) * STEP.swing : 0;
    const bob = moving ? Math.abs(Math.sin(walk)) * STEP.bob : Math.sin(time * 2 + x) * STEP.idleBob;
    const side = sideOf(dir),
        feet = y - bob;
    const headX = x + side * 1.5,
        headY = feet - HEAD.aboveFeet;
    fillEllipse(c, COLORS.shadow, x, y, 14, 5);
    drawBody(c, x, feet, look, swing);
    if (dir !== 'up') drawShirt(c, x + side * 2, feet, look);
    fillEllipse(c, look.skin, headX, headY, HEAD.radius, HEAD.radius);
    if (dir === 'up') {
        fillEllipse(c, look.hair, headX, headY - 1, 13.8, 13);
        return;
    }
    drawHair(c, headX, headY, look, side);
    drawFace(c, headX, headY, look, side, Math.sin(time * BLINK.speed + x) > BLINK.threshold);
}

/** Umriss einer Person relativ zum Fußpunkt (für Verdeckung) */
export const PERSON_BOX: Box = [-16, -66, 16, 6];

// ------------------------------------------------------------------ Roboter „Bit“
const ROBOT = {
    body: '#ffffff',
    edge: '#c6d2e1',
    visor: '#1b2a4a',
    eyes: '#4cf0ff',
    antenna: '#9aa9bd',
    lights: ['#ff8a3d', '#ffc24d'],
    thrust: '120,220,255',
    shadow: 'rgba(25,45,20,0.18)'
} as const;
const HOVER = { height: 36, amplitude: 4, speed: 3 };
const ROBOT_BLINK = { speed: 1.7, threshold: 0.97, eyelid: 0.3 };

/** hop und tilt: Sprunghöhe und Neigung beim Tanzen */
export function drawRobot(c: Context, x: number, y: number, time: number, hop = 0, tilt = 0): void {
    const height = HOVER.height + Math.sin(time * HOVER.speed) * HOVER.amplitude + hop;
    const eyeHeight = Math.sin(time * ROBOT_BLINK.speed) > ROBOT_BLINK.threshold ? 5 * ROBOT_BLINK.eyelid : 5;
    fillEllipse(c, ROBOT.shadow, x, y, 9, 3.5);
    c.save();
    c.translate(x, y - height);
    c.rotate(tilt);
    fillEllipse(c, `rgba(${ROBOT.thrust},${0.35 + Math.sin(time * 20) * 0.15})`, 0, 12, 5, 3);
    c.fillStyle = ROBOT.body;
    setStroke(c, ROBOT.edge, 1.5);
    roundedRect(c, -12, -10, 24, 20, 8);
    c.fill();
    c.stroke();
    fillRoundedRect(c, ROBOT.visor, -9, -6, 18, 9, 4);
    fillRoundedRect(c, ROBOT.eyes, -6, -4, 4, eyeHeight, 1.5);
    fillRoundedRect(c, ROBOT.eyes, 2, -4, 4, eyeHeight, 1.5);
    c.strokeStyle = ROBOT.antenna;
    strokeLine(c, [0, -10], [0, -17]);
    fillEllipse(c, ROBOT.lights[Math.sin(time * 4) > 0 ? 0 : 1], 0, -18, 2.6, 2.6);
    c.restore();
}
export const ROBOT_BOX: Box = [-13, -62, 13, 4];
