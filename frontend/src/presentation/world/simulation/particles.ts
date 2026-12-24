// Partikel der Welt: Staub, Funken, Ringe (Klickziel), Brunnentropfen, Konfetti, Feuerwerk, Text beim Einsammeln.
import { TAU, type Point } from '#domain/math.ts';
import { randomBetween } from '#domain/random.ts';
import { ellipse, fillEllipse, fillRect, setStroke, signText, type Context } from '../../canvas/shapes.ts';
import { PERFORMANCE } from '../config/performance.ts';

const CONFETTI = {
    colors: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c'],
    minSpeed: 120,
    maxSpeed: 380,
    upward: 220,
    gravity: 420,
    maxFall: 90,
    drag: 0.985,
    life: 1.6
};
const FIREWORK = {
    colors: ['#ffd166', '#ff6b6b', '#4cc9f0', '#80ed99', '#c77dff', '#ffffff'],
    rockets: 7,
    spread: 260,
    rise: 520,
    riseTime: 0.75,
    stagger: 0.45,
    sparks: 56,
    speed: 230,
    life: 1.4,
    gravity: 90
};
const DROP = { color: 'rgba(180,230,255,0.85)', gravity: 420, life: 0.9 };
const SPARKLE = { count: 14, speed: 90, life: 0.5 };
const RING_LIFE = 0.6;
const LABEL = { life: 1.3, color: '#e08a00', rise: 40, size: 15 };

type ParticleKind = 'dust' | 'spark' | 'ring' | 'drop' | 'glint' | 'confetti' | 'rocket' | 'fireworkSpark' | 'label';

interface Particle extends Point {
    kind: ParticleKind;
    velocityX: number;
    velocityY: number;
    gravity: number;
    /** Alter in Sekunden; negativ = erscheint erst noch */
    age: number;
    life: number;
    color: string;
    rotation: number;
    spin: number;
    text: string;
    /** Tropfen verschwinden, sobald sie hier landen */
    floor: number;
}
type NewParticle = Pick<Particle, 'kind' | 'x' | 'y' | 'life'> & Partial<Particle>;

/** Reine Dekoration hält die Bildrate nicht hoch. */
const isDecoration = ({ kind }: Particle) => kind === 'drop' || kind === 'glint';

const DRAW: Record<ParticleKind, (c: Context, particle: Particle, progress: number, zoom: number) => void> = {
    dust: (c, { x, y }, progress) => fillEllipse(c, `rgba(200,180,140,${0.5 * (1 - progress)})`, x, y, 3 + progress * 6, 2 + progress * 3),
    spark: drawSpark,
    glint: drawSpark,
    drop: (c, { x, y }) => fillEllipse(c, DROP.color, x, y, 2, 2.6),
    ring(c, { x, y }, progress) {
        const radius = 8 + progress * 26;
        setStroke(c, `rgba(255,255,255,${0.9 * (1 - progress)})`, 3);
        ellipse(c, x, y, radius, radius * 0.45);
        c.stroke();
    },
    rocket(c, { x, y }) {
        fillEllipse(c, '#fff4c2', x, y, 2.5, 2.5);
        fillEllipse(c, 'rgba(255,200,120,0.5)', x, y + 9, 1.6, 6);
    },
    fireworkSpark(c, { x, y, color }, progress) {
        c.globalAlpha = 1 - progress;
        fillEllipse(c, color, x, y, 3.4, 3.4);
    },
    confetti(c, { x, y, rotation, color }, progress) {
        c.globalAlpha = Math.min(1, (1 - progress) * 2);
        c.translate(x, y);
        c.rotate(rotation);
        fillRect(c, color, -4, -2.5, 8, 5);
    },
    label(c, { x, y, text }, progress, zoom) {
        c.globalAlpha = 1 - progress;
        signText(c, text, x, y - progress * LABEL.rise, LABEL.size / Math.max(zoom, 0.8), LABEL.color, 800);
    }
};

function drawSpark(c: Context, { x, y }: Particle, progress: number): void {
    const radius = 3 * (1 - progress) + 1;
    fillEllipse(c, `rgba(255,210,60,${1 - progress})`, x, y, radius, radius);
}

export class ParticleSystem {
    private particles: Particle[] = [];

    /** Ist etwas unterwegs, das flüssige Bewegung braucht? */
    get isLively(): boolean {
        return this.particles.some((particle) => !isDecoration(particle));
    }

    private add(particle: NewParticle): void {
        if (this.particles.length >= PERFORMANCE.maxParticles) return;
        this.particles.push({
            velocityX: 0,
            velocityY: 0,
            gravity: 0,
            age: 0,
            color: '',
            rotation: 0,
            spin: 0,
            text: '',
            floor: Infinity,
            ...particle
        });
    }

    ring({ x, y }: Point): void {
        this.add({ kind: 'ring', x, y, life: RING_LIFE });
    }

    /** Staub hinter der laufenden Figur */
    dust({ x, y }: Point, driftX: number): void {
        this.add({ kind: 'dust', x: x + randomBetween(-5, 5), y, velocityX: driftX, velocityY: -8, life: 0.5 });
    }

    drop({ x, y }: Point): void {
        const angle = Math.random() * TAU;
        const velocityX = Math.cos(angle) * randomBetween(30, 60);
        this.add({
            kind: 'drop',
            x,
            y: y - 38,
            velocityX,
            velocityY: -randomBetween(140, 200),
            gravity: DROP.gravity,
            life: DROP.life,
            floor: y + 6 + Math.sin(angle) * 18
        });
    }

    glint({ x, y }: Point): void {
        this.add({ kind: 'glint', x, y, velocityY: -30, life: 1 });
    }

    /** Eingesammelter Skill-Stern: Funken und sein Name */
    collect({ x, y }: Point, text: string): void {
        for (let i = 0; i < SPARKLE.count; i++) {
            const angle = (i / SPARKLE.count) * TAU;
            this.add({
                kind: 'spark',
                x,
                y: y - 14,
                velocityX: Math.cos(angle) * SPARKLE.speed,
                velocityY: Math.sin(angle) * SPARKLE.speed,
                life: SPARKLE.life
            });
        }
        this.add({ kind: 'label', x, y: y - 30, text, life: LABEL.life });
    }

    confetti({ x, y }: Point, count: number): void {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * TAU;
            const speed = randomBetween(CONFETTI.minSpeed, CONFETTI.maxSpeed);
            this.add({
                kind: 'confetti',
                x,
                y,
                velocityX: Math.cos(angle) * speed,
                velocityY: Math.sin(angle) * speed - CONFETTI.upward,
                gravity: CONFETTI.gravity,
                life: CONFETTI.life + Math.random(),
                color: CONFETTI.colors[i % CONFETTI.colors.length],
                rotation: angle,
                spin: randomBetween(-6, 6)
            });
        }
    }

    /** Raketen steigen gestaffelt auf und zerplatzen in bunte Funken. */
    fireworks({ x, y }: Point): void {
        for (let i = 0; i < FIREWORK.rockets; i++) {
            this.add({
                kind: 'rocket',
                x: x + randomBetween(-FIREWORK.spread, FIREWORK.spread),
                y,
                velocityX: randomBetween(-20, 20),
                velocityY: -FIREWORK.rise,
                age: -i * FIREWORK.stagger,
                life: FIREWORK.riseTime,
                color: FIREWORK.colors[i % FIREWORK.colors.length]
            });
        }
    }

    private explode({ x, y, color }: Particle): void {
        for (let i = 0; i < FIREWORK.sparks; i++) {
            const angle = (i / FIREWORK.sparks) * TAU;
            const speed = FIREWORK.speed * randomBetween(0.6, 1.1);
            this.add({
                kind: 'fireworkSpark',
                x,
                y,
                velocityX: Math.cos(angle) * speed,
                velocityY: Math.sin(angle) * speed,
                gravity: FIREWORK.gravity,
                life: FIREWORK.life + Math.random() * 0.4,
                color: i % 3 ? color : '#ffffff'
            });
        }
    }

    update(dt: number): void {
        const finished: Particle[] = [];
        this.particles = this.particles.filter((particle) => {
            particle.age += dt;
            if (particle.age < 0) return true;
            const hasLanded = particle.velocityY > 0 && particle.y > particle.floor;
            if (particle.age > particle.life || hasLanded) {
                finished.push(particle);
                return false;
            }
            particle.x += particle.velocityX * dt;
            particle.y += particle.velocityY * dt;
            particle.velocityY += particle.gravity * dt;
            if (particle.kind === 'confetti') {
                particle.velocityX *= CONFETTI.drag;
                particle.velocityY = Math.min(particle.velocityY, CONFETTI.maxFall);
                particle.rotation += particle.spin * dt;
            }
            return true;
        });
        for (const particle of finished) if (particle.kind === 'rocket') this.explode(particle);
    }

    draw(c: Context, zoom: number): void {
        for (const particle of this.particles) {
            if (particle.age < 0) continue;
            c.save();
            DRAW[particle.kind](c, particle, particle.age / particle.life, zoom);
            c.restore();
        }
    }
}
