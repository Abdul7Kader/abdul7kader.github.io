// Ankunft & Reisen: „Stempel-Jet“ – Flugzeug steuern, Länder-Stempel einsammeln, Gewittern ausweichen.
import { clamp, distance, TAU } from '#domain/math.ts';
import { hueOf, randomBetween, shuffled } from '#domain/random.ts';
import { fillEllipse, fillRect, type Context } from '../../canvas/shapes.ts';
import { BONUS, GOLD } from '../engine/colors.ts';
import type { GameContent, GameDefinition, MiniGame } from '../engine/game.ts';
import type { Round } from '../engine/round.ts';
import {
    drawCloud,
    drawHills,
    drawHome,
    drawPassport,
    drawPlane,
    drawStamp,
    drawStorm,
    drawTray,
    type Cloud,
    type Stamp
} from './drawing.ts';

const FLIGHT = {
    startSpeed: 230,
    speedGain: 7,
    lift: -1150,
    gravity: 680,
    maxRise: -330,
    maxFall: 370,
    top: 96,
    bottomGap: 74,
    bounce: 0.3,
    idleSpeed: 80
};
const SPAWN = { first: 0.9, min: 0.62, max: 0.95, stormShare: 0.24, stormAfter: 1.5, passportShare: 0.07, trioShare: 0.45, trioGap: 64 };
const PLANE = { x: 130, stormReach: 18, pickupReach: 27 };
const POINTS = { home: 3, stamp: 1, passport: 5, nearMiss: 1 };
/** So knapp am Gewitter vorbei gibt es einen Bonuspunkt */
const NEAR_MISS_PX = 34;
const HURT = { invulnerable: 1.3, spin: 0.7, fall: 160, zap: 0.35 };
const MAX_TRAY = 12;
const CLOUDS = 8;
const LIFT_KEYS = [' ', 'ArrowUp', 'w', 'W'];

interface Item {
    kind: 'home' | 'stamp' | 'passport' | 'storm';
    x: number;
    y: number;
    radius: number;
    name: string;
    hue: number;
    rotation: number;
    phase: number;
    isGone: boolean;
    /** Restzeit des Blitzes nach einem Treffer */
    zap: number;
    wasNear: boolean;
}

class StampJet implements MiniGame {
    readonly starScores = [6, 16, 30] as const;
    private readonly round: Round;
    private readonly countries: string[];
    private readonly labelScale: number;
    private readonly top: number;
    /** Im hohen Feld steigt und sinkt das Flugzeug kräftiger. */
    private readonly power: number;
    private readonly clouds: Cloud[];
    private readonly plane: { x: number; y: number; velocity: number; invulnerable: number; spin: number };
    private items: Item[];
    private readonly tray: Stamp[] = [];
    private isRising = false;
    private speed = FLIGHT.startSpeed;
    private scroll = 0;
    private nextSpawnIn = SPAWN.first;
    private nextCountry = 0;

    constructor(round: Round, { visitedCountries }: GameContent) {
        const { field } = round;
        this.round = round;
        this.countries = shuffled(visitedCountries);
        this.labelScale = field.labelScale;
        this.top = FLIGHT.top * field.labelScale;
        this.power = Math.sqrt(field.tallness);
        this.plane = { x: PLANE.x, y: field.centerY, velocity: 0, invulnerable: 0, spin: 0 };
        // Das erste Ziel ist sicher erreichbar: die Ankunft in Deutschland, genau auf Flughöhe
        this.items = [this.createItem('home', field.width + 60, field.centerY, 40, round.t('games.arrival.home'))];
        this.clouds = Array.from({ length: CLOUDS }, (_, index) => ({
            x: randomBetween(0, field.width),
            y: this.randomCloudHeight(),
            size: randomBetween(0.5, 1.2),
            isFar: index % 2 === 0
        }));
    }

    press(): void {
        this.isRising = true;
    }
    release(): void {
        this.isRising = false;
    }
    key(key: string, isDown: boolean): boolean {
        if (!LIFT_KEYS.includes(key)) return false;
        this.isRising = isDown;
        return true;
    }

    update(dt: number): void {
        const { round, plane } = this;
        const speed = round.isPlaying ? this.speed : FLIGHT.idleSpeed;
        this.scroll += speed * dt;
        this.driftClouds(speed * dt);
        if (round.isPlaying) {
            this.speed = (FLIGHT.startSpeed + round.elapsed * FLIGHT.speedGain) * round.pace;
            this.fly(dt);
            this.spawnItems(dt);
        } else {
            plane.y = round.field.centerY + Math.sin(round.clock * 2.2) * 14;
            plane.velocity = Math.cos(round.clock * 2.2) * 30;
        }
        plane.invulnerable = Math.max(0, plane.invulnerable - dt);
        plane.spin = Math.max(0, plane.spin - dt);
        for (const item of this.items) {
            if (round.isPlaying || item.kind !== 'home') item.x -= this.speed * dt;
            item.zap = Math.max(0, item.zap - dt);
            if (round.isPlaying) this.checkContact(item);
        }
        this.items = this.items.filter(({ isGone, x }) => !isGone && x > -90);
    }

    draw(c: Context): void {
        const { round, plane, scroll } = this;
        const { field, isNight } = round;
        for (const cloud of this.clouds) if (cloud.isFar) drawCloud(c, cloud, isNight ? 0.18 : 0.55);
        drawHills(c, field, {
            scroll: scroll * 0.25,
            offset: 1,
            amplitude: 26,
            base: field.height - 70,
            color: isNight ? '#4d6f4a' : '#9fd88a'
        });
        drawHills(c, field, {
            scroll: scroll * 0.6,
            offset: 4,
            amplitude: 18,
            base: field.height - 40,
            color: isNight ? '#3e6a3c' : '#6fbf5a'
        });
        for (const cloud of this.clouds) if (!cloud.isFar) drawCloud(c, cloud, isNight ? 0.3 : 0.9);
        for (const item of this.items) this.drawItem(c, item);
        drawTray(c, this.tray, field.height - 22);
        drawPlane(c, plane, plane.spin / HURT.spin);
        round.drawHint(c, round.t(this.isRising ? 'games.arrival.rising' : 'games.arrival.hint'), plane.x + 70, plane.y - 40, {
            size: 16,
            align: 'left'
        });
    }

    private drawItem(c: Context, item: Item): void {
        const { clock } = this.round;
        const { x, y } = item;
        switch (item.kind) {
            case 'stamp': {
                drawStamp(c, item, y + Math.sin(clock * 3 + x * 0.02) * 3, this.labelScale);
                return;
            }
            case 'home': {
                drawHome(c, x, y, item.radius, item.name, clock);
                return;
            }
            case 'passport': {
                drawPassport(c, x, y, clock);
                return;
            }
            case 'storm': {
                drawStorm(c, x, y, item.zap > 0 || Math.sin(clock * 9 + item.phase) > 0.92);
                return;
            }
        }
    }

    private createItem(kind: Item['kind'], x: number, y: number, radius: number, name = ''): Item {
        return {
            kind,
            x,
            y,
            radius,
            name,
            hue: hueOf(name),
            rotation: randomBetween(-0.3, 0.3),
            phase: Math.random() * TAU,
            isGone: false,
            zap: 0,
            wasNear: false
        };
    }

    private randomCloudHeight(): number {
        return randomBetween(40, this.round.field.height - 150);
    }

    private driftClouds(distanceFlown: number): void {
        const { width } = this.round.field;
        for (const cloud of this.clouds) {
            cloud.x -= (cloud.isFar ? 0.15 : 0.45) * cloud.size * distanceFlown;
            if (cloud.x < -120) Object.assign(cloud, { x: width + 100, y: this.randomCloudHeight() });
        }
    }

    private fly(dt: number): void {
        const { plane, power, round } = this;
        const floor = round.field.height - FLIGHT.bottomGap;
        const acceleration = (this.isRising ? FLIGHT.lift : FLIGHT.gravity) * power;
        plane.velocity = clamp(plane.velocity + acceleration * dt, FLIGHT.maxRise * power, FLIGHT.maxFall * power);
        plane.y += plane.velocity * dt;
        if (plane.y < this.top) {
            plane.y = this.top;
            plane.velocity = Math.max(0, plane.velocity);
        }
        if (plane.y > floor) {
            plane.y = floor;
            plane.velocity = -Math.abs(plane.velocity) * FLIGHT.bounce;
        }
        if (Math.random() < 0.6) {
            round.effects.burst(plane.x - 46, plane.y + 2, 1, ['rgba(255,255,255,0.85)'], 40, {
                direction: Math.PI,
                gravity: -30,
                life: 0.5,
                size: this.isRising ? 7 : 4
            });
        }
    }

    private spawnItems(dt: number): void {
        this.nextSpawnIn -= dt;
        if (this.nextSpawnIn > 0) return;
        this.nextSpawnIn = randomBetween(SPAWN.min, SPAWN.max);
        const { field, elapsed } = this.round;
        const chance = Math.random();
        if (chance < SPAWN.stormShare && elapsed > SPAWN.stormAfter) {
            this.items.push(this.createItem('storm', field.width + 60, randomBetween(this.top, field.height - 110), 32));
        } else if (chance < SPAWN.stormShare + SPAWN.passportShare) {
            this.items.push(this.createItem('passport', field.width + 40, randomBetween(this.top, field.height - 120), 24));
        } else this.spawnStamps(Math.random() < SPAWN.trioShare ? 3 : 1);
    }

    private spawnStamps(count: number): void {
        const { field, t } = this.round;
        const start = randomBetween(80, field.height - 120);
        const slope = randomBetween(-45, 45);
        for (let i = 0; i < count; i++) {
            const name = this.countries[this.nextCountry++ % this.countries.length] ?? t('games.arrival.world');
            const y = clamp(start + slope * i, this.top, field.height - 100);
            this.items.push(this.createItem('stamp', field.width + 40 + i * SPAWN.trioGap, y, 26 * this.labelScale, name));
        }
    }

    private checkContact(item: Item): void {
        const { plane } = this;
        const gap = distance(item.x, item.y, plane.x + 8, plane.y) - item.radius;
        if (item.kind === 'storm') this.checkStorm(item, gap - PLANE.stormReach);
        else if (gap < PLANE.pickupReach) this.collect(item);
    }

    private checkStorm(item: Item, gap: number): void {
        const { plane, round } = this;
        if (plane.invulnerable > 0) return;
        if (gap < 0) {
            item.zap = HURT.zap;
            Object.assign(plane, { invulnerable: HURT.invulnerable, spin: HURT.spin, velocity: HURT.fall });
            round.miss(plane.x, plane.y - 40, round.t('games.arrival.turbulence'));
            round.effects.flash('#fff', 0.55);
            round.freeze(60);
        } else if (!item.wasNear && item.x < plane.x && gap < NEAR_MISS_PX) {
            item.wasNear = true;
            round.addPoints(POINTS.nearMiss, plane.x + 40, plane.y - 44, round.t('games.arrival.close'), BONUS);
            round.play('whoosh');
        }
    }

    private collect(item: Item): void {
        const { round } = this;
        const { effects, t } = round;
        const { x, y, name, hue } = item;
        item.isGone = true;
        switch (item.kind) {
            case 'stamp':
                this.tray.push({ x, name, hue, rotation: 0, radius: 0 });
                if (this.tray.length > MAX_TRAY) this.tray.shift();
                round.hit(POINTS.stamp, x, y - 30, name);
                round.play('coin');
                effects.burst(x, y, 14, [`hsl(${hue},80%,60%)`, '#ffe08a', '#fff'], 230, { shape: 'star', size: 6 });
                break;
            case 'home':
                round.hit(POINTS.home, x, y - 50, name, GOLD);
                round.play('bonus');
                effects.ring(x, y, GOLD, 60);
                effects.burst(x, y, 26, [GOLD, '#fff', '#ff8a3d'], 280, { shape: 'star', size: 7 });
                break;
            case 'passport':
                round.hit(POINTS.passport, x, y - 30, t('games.arrival.passport'), GOLD);
                round.play('bonus');
                effects.flash('#ffe08a', 0.35);
                effects.ring(x, y, GOLD, 50);
                effects.burst(x, y, 34, [GOLD, '#ffb703', '#fff'], 320, { shape: 'star', size: 7 });
        }
    }
}

export const stampJet: GameDefinition = {
    create: (round, content) => new StampJet(round, content),
    moon: ({ width }) => ({ x: width - 90, y: 80 }),
    paintBackground(c, { width, height }) {
        const sky = c.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#4aa3f0');
        sky.addColorStop(0.7, '#a9dcff');
        sky.addColorStop(1, '#e3f5ff');
        fillRect(c, sky, 0, 0, width, height);
        fillEllipse(c, 'rgba(255,236,170,0.35)', width - 90, 80, 54, 54);
        fillEllipse(c, '#ffe9a8', width - 90, 80, 32, 32);
    }
};
