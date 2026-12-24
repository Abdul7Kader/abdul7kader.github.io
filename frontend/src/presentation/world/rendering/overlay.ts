// Liegt über allem: startendes Flugzeug, Partikel, Wolkenschatten, Vögel, Beschriftungen und der Pfeil zum nächsten Ziel.
import { EMOJI_FONT, FONT, fillEllipse, fillPolygon, fillRoundedRect, setStroke, signText, type Context } from '../../canvas/shapes.ts';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { RUNWAY, type BuildingStyle } from '../config/layout.ts';
import { buildingEdges, type Box } from '../geometry.ts';
import type { ParticleSystem } from '../simulation/particles.ts';
import { drawPlane } from '../sprites/props.ts';
import type { BirdFlock, Cloud, Station, WorldState } from '../state.ts';
import type { SceneInfo } from './scene.ts';
import type { SpriteCache } from './sprite-cache.ts';
import type { Viewport } from './viewport.ts';

/** Höhe der Beschriftung über dem Dach (Türme und Kräne ragen darüber hinaus) */
const LABEL_LIFT: Record<BuildingStyle, number> = {
    career: 100,
    airport: 30,
    school: 136,
    construction: 60,
    lab: 34,
    boathouse: 34,
    finale: 34
};
const LABEL = { size: 13, minZoom: 0.75, glowRoom: 22, room: 2, bounce: 8 };
const HINT = { aboveDoor: 90, bob: 4 };
const TAKEOFF = { start: 80, rollTime: 4, acceleration: 32, speed: 260, liftAt: 3.2, climbTime: 2.5, maxLift: 3 };
const BIRD = { gapX: 18, gapY: 4, zigzag: 10, wing: 7, flap: 4, flapSpeed: 10 };
const CLOUD_STOPS = [
    [0, 0.07],
    [0.6, 0.04],
    [1, 0]
] as const;
const EDGE_ARROW = { margin: 56, topBar: 40, radius: 24, color: 'rgba(255,138,61,0.95)', emojiSize: 20 };

export class Overlay {
    private readonly state: WorldState;
    private readonly viewport: Viewport;
    private readonly sprites: SpriteCache;
    private readonly particles: ParticleSystem;

    constructor(state: WorldState, viewport: Viewport, sprites: SpriteCache, particles: ParticleSystem) {
        this.state = state;
        this.viewport = viewport;
        this.sprites = sprites;
        this.particles = particles;
    }

    draw(c: Context, view: Box, info: SceneInfo): void {
        const { state } = this;
        this.drawTakeoff(c);
        this.particles.draw(c, this.viewport.zoom);
        state.clouds.forEach((cloud, index) => {
            if (cloud.x + cloud.radiusX > view[0] && cloud.x - cloud.radiusX < view[2]) this.drawCloud(c, cloud, index, info);
        });
        setStroke(c, info.palette.bird, 2);
        for (const flock of state.birds) this.drawBirds(c, flock);
        for (const station of state.stations) this.drawLabel(c, station, info);
        if (info.nearbyStation && !state.isPreview) this.drawDoorHint(c, info.nearbyStation, info);
        if (info.nextStation && !state.isPreview) this.drawEdgeArrow(c, info.nextStation, info);
    }

    /** Schriftgröße, die auch herausgezoomt lesbar bleibt */
    private get labelSize(): number {
        return Math.round((LABEL.size / Math.max(this.viewport.zoom, LABEL.minZoom)) * 10) / 10;
    }

    private drawTakeoff(c: Context): void {
        const { flightTime } = this.state.plane;
        if (flightTime === null) return;
        const rolled = Math.min(flightTime, TAKEOFF.rollTime) ** 2 * TAKEOFF.acceleration;
        const flown = Math.max(0, flightTime - TAKEOFF.rollTime) * TAKEOFF.speed;
        const lift = Math.max(0, (flightTime - TAKEOFF.liftAt) / TAKEOFF.climbTime);
        drawPlane(
            c,
            RUNWAY.x + TAKEOFF.start + rolled + flown,
            RUNWAY.y + RUNWAY.height / 2,
            1 + lift * 0.4,
            Math.min(lift, TAKEOFF.maxLift)
        );
    }

    private drawCloud(c: Context, { x, y, radiusX, radiusY }: Cloud, index: number, { palette }: SceneInfo): void {
        const paint = (context: Context) => {
            const shadow = context.createRadialGradient(0, 0, 0, 0, 0, radiusX);
            for (const [at, alpha] of CLOUD_STOPS) shadow.addColorStop(at, `rgba(${palette.cloudShadow},${alpha})`);
            context.scale(1, radiusY / radiusX);
            fillEllipse(context, shadow, 0, 0, radiusX, radiusX);
        };
        this.sprites.draw(c, { key: `cloud:${index}`, box: [-radiusX, -radiusY, radiusX, radiusY], paint }, x, y);
    }

    private drawBirds(c: Context, flock: BirdFlock): void {
        for (let i = 0; i < flock.count; i++) {
            const x = flock.x - i * BIRD.gapX;
            const y = flock.y + (i % 2) * BIRD.zigzag + i * BIRD.gapY;
            const wingY = y - Math.sin(this.state.time * BIRD.flapSpeed + i) * BIRD.flap;
            c.beginPath();
            c.moveTo(x - BIRD.wing, wingY);
            c.quadraticCurveTo(x - 3, y - 3, x, y);
            c.quadraticCurveTo(x + 3, y - 3, x + BIRD.wing, wingY);
            c.stroke();
        }
    }

    private drawLabel(c: Context, station: Station, info: SceneInfo): void {
        const { colors, text } = this.labelFor(station, info);
        const isNext = station === info.nextStation;
        const hasGlow = isNext || station === this.state.hoveredStation;
        const size = this.labelSize;
        c.font = `700 ${size}px ${FONT}`;
        const halfWidth = c.measureText(text).width / 2 + size * 0.7;
        const room = hasGlow ? LABEL.glowRoom : LABEL.room;
        const paint = (context: Context) => {
            if (hasGlow) {
                context.shadowColor = info.palette.label.glow;
                context.shadowBlur = 18 * this.viewport.scale;
            }
            fillRoundedRect(context, colors, -halfWidth, -size, halfWidth * 2, size * 2, size);
            context.shadowBlur = 0;
            signText(context, text, 0, 1, size, info.palette.label.text);
        };
        const bounce = isNext && !info.still ? Math.abs(Math.sin(this.state.time * 3)) * LABEL.bounce : 0;
        this.sprites.draw(
            c,
            {
                key: `label:${station.id}`,
                box: [-halfWidth - room, -size - room, halfWidth + room, size + room],
                paint,
                version: `${text}|${colors}|${hasGlow}`
            },
            station.x + station.width / 2,
            buildingEdges(station).roofTop - LABEL_LIFT[station.style] - bounce
        );
    }

    private labelFor(
        { id, title }: Station,
        { isLocked, isVisited, nextStation, palette: { label } }: SceneInfo
    ): { text: string; colors: string } {
        if (isLocked(id)) return { text: `🔒 ${title}`, colors: label.locked };
        const { emoji } = CHAPTER_APPEARANCE[id];
        if (isVisited(id)) return { text: `${emoji} ${title}  ✓`, colors: label.visited };
        return { text: `${emoji} ${title}`, colors: nextStation?.id === id ? label.next : label.normal };
    }

    private drawDoorHint(c: Context, { id, door }: Station, { t, isLocked, hasTouch, palette: { hint } }: SceneInfo): void {
        const text = t(isLocked(id) ? 'world.locked' : hasTouch ? 'world.enterTouch' : 'world.enterKeys');
        const size = this.labelSize;
        const y = door.y - HINT.aboveDoor + Math.sin(this.state.time * 5) * HINT.bob;
        c.font = `800 ${size}px ${FONT}`;
        const width = c.measureText(text).width + size * 1.6;
        fillRoundedRect(c, hint.bg, door.x - width / 2, y - size, width, size * 2, 8);
        signText(c, text, door.x, y + 1, size, hint.text, 800);
    }

    /** Liegt das nächste Ziel außerhalb des Bildes, zeigt ein Pfeil am Rand dorthin. */
    private drawEdgeArrow(c: Context, { id, door }: Station, { palette }: SceneInfo): void {
        const { cssWidth, cssHeight, zoom, pixelRatio } = this.viewport;
        const { camera, time } = this.state;
        const x = (door.x - camera.x) * zoom;
        const y = (door.y - 40 - camera.y) * zoom;
        const { margin, topBar, radius } = EDGE_ARROW;
        const isVisible = x >= margin && x <= cssWidth - margin && y >= margin + topBar && y <= cssHeight - margin;
        if (isVisible) return;
        const [centerX, centerY] = [cssWidth / 2, cssHeight / 2];
        const [dx, dy] = [x - centerX, y - centerY];
        const share = Math.min((centerX - margin) / Math.abs(dx || 1), (centerY - margin) / Math.abs(dy || 1));
        c.save();
        c.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        c.translate(centerX + dx * share, centerY + dy * share);
        fillEllipse(c, EDGE_ARROW.color, 0, 0, radius, radius);
        setStroke(c, '#fff', 3);
        c.stroke();
        c.font = `${EDGE_ARROW.emojiSize}px ${EMOJI_FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(CHAPTER_APPEARANCE[id].emoji, 0, 1);
        c.rotate(Math.atan2(dy, dx));
        fillPolygon(c, palette.edgeArrow, [34 + Math.sin(time * 6) * 3, 0], [24, -9], [24, 9]);
        c.restore();
    }
}
