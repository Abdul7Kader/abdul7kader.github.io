// Veränderlicher Zustand der Spielwelt. Simulation schreibt ihn, Renderer liest ihn.
import type { ChapterId } from '#shared/contracts/chapters.ts';
import type { Point } from '#domain/math.ts';
import { DOOR_OFFSET_Y, SPAWN, STATIONS, type StationLayout } from './config/layout.ts';
import { PLAYER_LOOK } from './config/palette.ts';
import type { Person } from './sprites/people.ts';
import type { PropKind } from './sprites/props.ts';
import type { TreeVariant } from './sprites/trees.ts';

export interface Station extends StationLayout {
    title: string;
    door: Point;
    /** 0 = deckend, 1 = durchscheinend, weil die Spielfigur dahinter steht */
    fade: number;
}
export interface Tree extends Point {
    size: number;
    trunkRadius: number;
    variant: TreeVariant;
}
export interface Prop extends Point {
    kind: PropKind;
    /** Radius, in den niemand hineinlaufen kann; 0 = begehbar */
    solidRadius: number;
}
export interface Resident extends Point, Person {
    home: Point;
    target: Point;
    pauseLeft: number;
    nextFact: number;
    silentFor: number;
}
export interface Player extends Point, Person {
    path: Point[] | null;
    /** Kapitel, das am Ende des Wegs betreten wird */
    destination: ChapterId | null;
    stuckFrames: number;
}
export interface Robot extends Point {
    danceUntil: number;
    sway: number;
    hop: number;
    tilt: number;
}
export interface SkillStar extends Point {
    label: string;
    collected: boolean;
    /** Versatz der Schwebebewegung */
    phase: number;
}
export interface Duck {
    angle: number;
    orbit: number;
    speed: number;
}
export interface Cloud extends Point {
    radiusX: number;
    radiusY: number;
    speed: number;
}
export interface BirdFlock extends Point {
    speed: number;
    count: number;
}

export interface WorldState {
    /** Weltzeit in Sekunden – treibt alle Animationen */
    time: number;
    /** Vorschau-Kamera hinter dem Startbildschirm */
    isPreview: boolean;
    /** Dialog offen: keine Eingaben, kein Bild */
    isCovered: boolean;
    camera: Point;
    stations: Station[];
    trees: Tree[];
    props: Prop[];
    residents: Resident[];
    skillStars: SkillStar[];
    ducks: Duck[];
    clouds: Cloud[];
    birds: BirdFlock[];
    /** flightTime ist null, solange das Flugzeug parkt */
    plane: { flightTime: number | null; nextStartIn: number };
    player: Player;
    robot: Robot;
    hoveredStation: Station | null;
}

export function createState(): WorldState {
    return {
        time: 0,
        isPreview: true,
        isCovered: false,
        camera: { x: 0, y: 0 },
        stations: STATIONS.map((station) => ({
            ...station,
            title: '',
            door: { x: station.x + station.width / 2, y: station.base + DOOR_OFFSET_Y },
            fade: 0
        })),
        trees: [],
        props: [],
        residents: [],
        skillStars: [],
        ducks: [],
        clouds: [],
        birds: [],
        plane: { flightTime: null, nextStartIn: 6 },
        player: { ...SPAWN, look: PLAYER_LOOK, dir: 'up', moving: false, walk: 0, path: null, destination: null, stuckFrames: 0 },
        robot: { x: SPAWN.x - 40, y: SPAWN.y + 10, danceUntil: 0, sway: 0, hop: 0, tilt: 0 },
        hoveredStation: null
    };
}
