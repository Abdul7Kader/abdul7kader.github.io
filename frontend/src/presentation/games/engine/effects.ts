// Rückmeldung fürs Auge: Funken, Ringe, aufsteigende Texte, Wackeln und Aufblitzen.
import { clamp, easeOut, TAU } from '#domain/math.ts';
import { pickRandom, randomBetween } from '#domain/random.ts';
import { ellipse, fillEllipse, fillRect, fillStar, setStroke, type Context } from '../../canvas/shapes.ts';
import type { Field } from './field.ts';
import { drawText, measureText } from './text.ts';

const MAX_PARTICLES = 500;
const TEXT = { life: 0.95, fadeFrom: 0.6, rise: 42, margin: 10, minY: 74, sameSpot: 60, size: 22 };
const RING_LIFE = 0.45;
const SHAKE = { decay: 45, min: 0.2 };
const FLASH_DECAY = 2.4;

type Shape = 'dot' | 'star' | 'confetti' | 'ring';

interface Particle {
    x: number;
    y: number;
    velocityX: number;
    velocityY: number;
    age: number;
    life: number;
    color: string;
    size: number;
    gravity: number;
    shape: Shape;
    rotation: number;
    spin: number;
}
interface FloatingText {
    x: number;
    y: number;
    text: string;
    color: string;
    size: number;
    age: number;
}
export interface BurstOptions {
    shape?: Shape;
    size?: number;
    gravity?: number;
    life?: number;
    /** Hauptrichtung in Bogenmaß; ohne Angabe in alle Richtungen */
    direction?: number;
    spread?: number;
}

export class Effects {
    private particles: Particle[] = [];
    private texts: FloatingText[] = [];
    private shakeStrength = 0;
    private flashAlpha = 0;
    private flashColor = '#fff';
    private readonly field: Field;
    /** Keine Bewegung gewünscht: ohne Wackeln */
    private readonly still: boolean;

    constructor(field: Field, still: boolean) {
        this.field = field;
        this.still = still;
    }

    get isActive(): boolean {
        return this.particles.length > 0;
    }

    burst(x: number, y: number, count: number, colors: readonly string[], speed: number, options: BurstOptions = {}): void {
        const { shape = 'dot', size = 5, gravity = 500, life = 0.7, direction, spread = 0.6 } = options;
        for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
            const angle = direction === undefined ? Math.random() * TAU : direction + randomBetween(-spread, spread);
            const velocity = speed * randomBetween(0.35, 1);
            this.particles.push({
                x,
                y,
                shape,
                gravity,
                velocityX: Math.cos(angle) * velocity,
                velocityY: Math.sin(angle) * velocity,
                age: 0,
                life: life * randomBetween(0.6, 1.2),
                color: pickRandom(colors),
                size: size * randomBetween(0.6, 1.3),
                rotation: Math.random() * TAU,
                spin: randomBetween(-8, 8)
            });
        }
    }

    ring(x: number, y: number, color: string, radius: number): void {
        this.particles.push({
            x,
            y,
            velocityX: 0,
            velocityY: 0,
            age: 0,
            life: RING_LIFE,
            color,
            size: radius,
            gravity: 0,
            shape: 'ring',
            rotation: 0,
            spin: 0
        });
    }

    /** Aufsteigender Text. Derselbe Text an derselben Stelle ersetzt den vorigen, statt ihn zu überdecken. */
    text(x: number, y: number, text: string, color = '#fff', size = TEXT.size): void {
        this.texts = this.texts.filter((other) => other.text !== text || Math.abs(other.x - x) >= TEXT.sameSpot);
        this.texts.push({ x, y, text, color, size: size * this.field.labelScale, age: 0 });
    }

    shake(strength: number): void {
        if (!this.still) this.shakeStrength = Math.max(this.shakeStrength, strength);
    }

    flash(color: string, alpha: number): void {
        this.flashColor = color;
        this.flashAlpha = alpha;
    }

    update(dt: number): void {
        for (const particle of this.particles) {
            particle.age += dt;
            particle.velocityY += particle.gravity * dt;
            particle.velocityX *= 1 - dt * 1.2;
            particle.x += particle.velocityX * dt;
            particle.y += particle.velocityY * dt;
            particle.rotation += particle.spin * dt;
        }
        this.particles = this.particles.filter(({ age, life }) => age < life);
        for (const text of this.texts) text.age += dt;
        this.texts = this.texts.filter(({ age }) => age < TEXT.life);
        this.shakeStrength = Math.max(0, this.shakeStrength - dt * SHAKE.decay);
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * FLASH_DECAY);
    }

    applyShake(c: Context): void {
        if (this.shakeStrength > SHAKE.min)
            c.translate((Math.random() - 0.5) * this.shakeStrength, (Math.random() - 0.5) * this.shakeStrength);
    }

    draw(c: Context): void {
        for (const particle of this.particles) {
            const remaining = 1 - particle.age / particle.life;
            c.globalAlpha = Math.min(1, remaining * 1.5);
            drawParticle(c, particle, remaining);
        }
        for (const text of this.texts) this.drawFloatingText(c, text);
        c.globalAlpha = 1;
    }

    drawFlash(c: Context): void {
        if (this.flashAlpha <= 0) return;
        c.globalAlpha = this.flashAlpha;
        fillRect(c, this.flashColor, 0, 0, this.field.width, this.field.height);
        c.globalAlpha = 1;
    }

    private drawFloatingText(c: Context, { x, y, text, color, size, age }: FloatingText): void {
        const { width, labelScale } = this.field;
        const scale = age < 0.12 ? 0.5 + (age / 0.12) * 0.7 : 1.2 - Math.min(0.2, (age - 0.12) * 1.5);
        const half = Math.min(width / 2 - TEXT.margin, (measureText(c, text, size) / 2) * scale + TEXT.margin);
        c.globalAlpha = age > TEXT.fadeFrom ? 1 - (age - TEXT.fadeFrom) / (TEXT.life - TEXT.fadeFrom) : 1;
        c.save();
        c.translate(clamp(x, half, width - half), Math.max(TEXT.minY * labelScale, y - easeOut(age / TEXT.life) * TEXT.rise));
        c.scale(scale, scale);
        drawText(c, text, 0, 0, size, color, { outline: 5 });
        c.restore();
    }
}

function drawParticle(c: Context, { x, y, size, color, shape, rotation }: Particle, remaining: number): void {
    switch (shape) {
        case 'ring':
            setStroke(c, color, 4 * remaining);
            ellipse(c, x, y, size * (1.4 - remaining), size * (1.4 - remaining));
            c.stroke();
            break;
        case 'confetti':
            c.save();
            c.translate(x, y);
            c.rotate(rotation);
            fillRect(c, color, -size / 2, -size / 3, size, size * 0.66);
            c.restore();
            break;
        case 'star':
            fillStar(c, color, x, y, size, size * 0.45, 5, rotation);
            break;
        case 'dot':
            fillEllipse(c, color, x, y, size * (0.4 + 0.6 * remaining), size * (0.4 + 0.6 * remaining));
    }
}
