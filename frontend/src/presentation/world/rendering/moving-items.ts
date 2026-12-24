// Alles, was sich bewegt oder verändert, als Liste zeichenbarer Dinge für das aktuelle Bild.
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { ellipse, FONT, fillEllipse, fillStar, setStroke, signText, type Context } from '../../canvas/shapes.ts';
import { FOUNTAIN, PROPS } from '../config/layout.ts';
import { offsetBox, type Box } from '../geometry.ts';
import { BUILDINGS } from '../sprites/buildings/index.ts';
import { drawPerson, drawRobot, PERSON_BOX, ROBOT_BOX } from '../sprites/people.ts';
import { drawFlag, drawFountain, drawPlane, FLAG_BOX, FLAG_OFFSET, PLANE_BOX } from '../sprites/props.ts';
import type { Player, SkillStar, Station, WorldState } from '../state.ts';
import { drawLakeLife, LAKE_BOX } from './lake-life.ts';
import type { SceneInfo, SceneItem } from './scene.ts';
import { buildingBox, type Scenery } from './scenery.ts';
import type { SpriteCache, SpriteSource } from './sprite-cache.ts';

/** Ringe am Boden gehören mit zur Figur */
const PLAYER_BOX: Box = [-34, PERSON_BOX[1], 34, 16];
const FOUNTAIN_BOX: Box = [-FOUNTAIN.radius - 8, -44, FOUNTAIN.radius + 8, FOUNTAIN.radius * 0.7];
const DANCE_ROOM = { side: 20, above: 14 };
const DOOR_RING = { box: [-60, -34, 60, 26] as Box, minRadius: 22, growth: 34, speed: 1.2, flatness: 0.45 };
const PLAYER_RING = { minRadius: 16, growth: 16, speed: 0.9, flatness: 0.42, alpha: 0.55 };
const STAR_BOX: Box = [-60, -40, 60, 22];
const FADED_ALPHA = 0.62;
/** Bewegte Gebäudeteile liegen minimal vor ihrem Gebäude. */
const JUST_IN_FRONT = 0.01;

const STAR_SPRITE: SpriteSource = {
    key: 'skill-star',
    box: [-18, -18, 18, 18],
    paint(c) {
        fillEllipse(c, 'rgba(255,220,80,0.3)', 0, 0, 16, 16);
        fillStar(c, '#ffcd3c', 0, 0, 11, 4.6);
        setStroke(c, '#e09b00', 1.5);
        c.stroke();
    }
};

function drawPulseRing(c: Context, x: number, y: number, rgb: string, time: number, ring: typeof PLAYER_RING, lineWidth: number): void {
    const progress = (time * ring.speed) % 1;
    const radius = ring.minRadius + progress * ring.growth;
    setStroke(c, `rgba(${rgb},${ring.alpha * (1 - progress)})`, lineWidth);
    ellipse(c, x, y, radius, radius * ring.flatness);
    c.stroke();
}

export class MovingItems {
    private readonly state: WorldState;
    private readonly scenery: Scenery;
    private readonly sprites: SpriteCache;

    constructor(state: WorldState, scenery: Scenery, sprites: SpriteCache) {
        this.state = state;
        this.scenery = scenery;
        this.sprites = sprites;
    }

    /** Liegt am Boden, unter allem Übrigen: See, Zielring, Skill-Sterne */
    onGround(info: SceneInfo, zoom: number): SceneItem[] {
        const { time, ducks, skillStars, isPreview } = this.state;
        const { nextStation, palette } = info;
        const items: SceneItem[] = [{ depth: 0, box: LAKE_BOX, draw: (c) => drawLakeLife(c, ducks, time, palette.waves) }];
        if (nextStation && !isPreview) {
            const { x, y } = nextStation.door;
            items.push({
                depth: 0,
                box: offsetBox(DOOR_RING.box, x, y),
                draw: (c) => drawPulseRing(c, x, y - 4, palette.nextRing, time, { ...DOOR_RING, alpha: 1 }, 4)
            });
        }
        const open = skillStars.filter(({ collected }) => !collected);
        return items.concat(open.map((star) => this.skillStar(star, info, zoom)));
    }

    /** Steht in der Welt und kann verdeckt werden: Figuren, Gebäudedetails, Fähnchen, Brunnen, Flugzeug */
    standing(info: SceneInfo): SceneItem[] {
        const { time, residents, player, stations, plane } = this.state;
        const items: SceneItem[] = [
            ...residents.map((resident) => ({
                depth: resident.y,
                box: offsetBox(PERSON_BOX, resident.x, resident.y),
                draw: (c: Context) => drawPerson(c, resident.x, resident.y, resident, time)
            })),
            this.player(player, info),
            this.robot(),
            ...stations.flatMap((station) => this.stationDetails(station, info)),
            {
                depth: FOUNTAIN.y + 30,
                box: offsetBox(FOUNTAIN_BOX, FOUNTAIN.x, FOUNTAIN.y),
                draw: (c) => drawFountain(c, FOUNTAIN.x, FOUNTAIN.y, FOUNTAIN.radius, time)
            }
        ];
        if (plane.flightTime === null) {
            const { x, y } = PROPS.parkedPlane;
            items.push({ depth: y, box: offsetBox(PLANE_BOX, x, y), draw: (c) => drawPlane(c, x, y) });
        }
        return items;
    }

    private skillStar({ x, y, label, phase }: SkillStar, { palette }: SceneInfo, zoom: number): SceneItem {
        const size = Math.round((10 / Math.max(zoom, 0.8)) * 10) / 10;
        return {
            depth: 0,
            box: offsetBox(STAR_BOX, x, y),
            draw: (c) => {
                fillEllipse(c, 'rgba(25,50,20,0.18)', x, y + 2, 9, 3);
                this.sprites.draw(c, STAR_SPRITE, x, y - 16 + Math.sin(this.state.time * 3 + phase) * 4);
                c.font = `700 ${size}px ${FONT}`;
                const halfWidth = c.measureText(label).width / 2 + 2;
                const paint = (context: Context) => signText(context, label, 0, 0, size, palette.starLabel);
                this.sprites.draw(c, { key: `skill:${label}`, box: [-halfWidth, -size, halfWidth, size], paint }, x, y + 12);
            }
        };
    }

    private player(player: Player, { palette }: SceneInfo): SceneItem {
        const { x, y } = player;
        const { time } = this.state;
        return {
            depth: y,
            box: offsetBox(PLAYER_BOX, x, y),
            draw(c) {
                drawPulseRing(c, x, y, palette.playerRing, time, PLAYER_RING, 2.5);
                drawPerson(c, x, y, player, time);
            }
        };
    }

    private robot(): SceneItem {
        const { robot, time } = this.state;
        const [left, top, right, bottom] = ROBOT_BOX;
        const box: Box = [left - DANCE_ROOM.side, top - DANCE_ROOM.above, right + DANCE_ROOM.side, bottom];
        return {
            depth: robot.y,
            box: offsetBox(box, robot.x, robot.y),
            draw: (c) => drawRobot(c, robot.x + robot.sway, robot.y, time, robot.hop, robot.tilt)
        };
    }

    private stationDetails(station: Station, { still, isVisited }: SceneInfo): SceneItem[] {
        const { time } = this.state;
        const { animation } = BUILDINGS[station.style];
        const items: SceneItem[] = [];
        if (station.fade > 0) {
            // Spielfigur dahinter: das ganze Gebäude durchscheinend zeichnen
            items.push({
                depth: station.base,
                box: buildingBox(station),
                draw: (c) => {
                    c.globalAlpha = 1 - station.fade * FADED_ALPHA;
                    this.scenery.drawBuilding(c, station);
                    animation?.draw(c, station, time, still);
                    c.globalAlpha = 1;
                }
            });
        } else if (animation) {
            items.push({
                depth: station.base + JUST_IN_FRONT,
                box: animation.box(station),
                draw: (c) => animation.draw(c, station, time, still)
            });
        }
        if (isVisited(station.id)) {
            const x = station.door.x + FLAG_OFFSET.x;
            const y = station.door.y + FLAG_OFFSET.y;
            const [color] = CHAPTER_APPEARANCE[station.id].colors;
            items.push({ depth: y, box: offsetBox(FLAG_BOX, x, y), draw: (c) => drawFlag(c, x, y, color, time, still) });
        }
        return items;
    }
}
