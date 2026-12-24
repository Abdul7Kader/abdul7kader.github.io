// Unbewegliche Umgebung: Bäume, Requisiten und Gebäude, nach Tiefe sortiert.
import { TAU } from '#domain/math.ts';
import type { Context } from '../../canvas/shapes.ts';
import type { NightLight } from '../config/palette.ts';
import { buildingEdges, offsetBox, overlaps, type Box } from '../geometry.ts';
import { BUILDINGS } from '../sprites/buildings/index.ts';
import { LAMP_LIGHT, PROP_SPRITES } from '../sprites/props.ts';
import { paintTree, TREE_BOX, TREE_SIZE_STEP } from '../sprites/trees.ts';
import type { Prop, Station, Tree, WorldState } from '../state.ts';
import type { SceneInfo, SceneItem } from './scene.ts';
import type { SpriteCache } from './sprite-cache.ts';

const LAMP_GLOW = {
    radius: 26,
    stops: [
        [0, 0.9],
        [0.35, 0.35],
        [1, 0]
    ]
} as const;

/** Nacht: nur dort abdunkeln, wo schon gemalt ist */
function tint(c: Context, night: NightLight | null): void {
    if (!night) return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = night.tint;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
}

/** Lichtschein um die Lampe, nach der Abdunklung aufgemalt */
function lightLamp(c: Context, night: NightLight | null): void {
    if (!night) return;
    const { x, y } = LAMP_LIGHT;
    const glow = c.createRadialGradient(x, y, 0, x, y, LAMP_GLOW.radius);
    for (const [at, alpha] of LAMP_GLOW.stops) glow.addColorStop(at, `rgba(${night.lampGlow},${alpha})`);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = glow;
    c.beginPath();
    c.arc(x, y, LAMP_GLOW.radius, 0, TAU);
    c.fill();
    c.restore();
}

export function buildingBox(station: Station): Box {
    const { padding } = BUILDINGS[station.style];
    return [
        station.x - padding.left,
        buildingEdges(station).roofTop - padding.top,
        station.x + station.width + padding.right,
        station.base + padding.bottom
    ];
}

interface SceneryItem extends SceneItem {
    station?: Station;
}

export class Scenery {
    private readonly items: SceneryItem[];
    private readonly sprites: SpriteCache;
    private readonly info: () => SceneInfo;

    constructor(state: WorldState, sprites: SpriteCache, info: () => SceneInfo) {
        this.sprites = sprites;
        this.info = info;
        this.items = [
            ...state.trees.map((tree) => this.treeItem(tree)),
            ...state.props.map((prop) => this.propItem(prop)),
            ...state.stations.map((station) => ({
                station,
                depth: station.base,
                box: buildingBox(station),
                draw: (c: Context) => this.drawBuilding(c, station)
            }))
        ].sort((a, b) => a.depth - b.depth);
    }

    /** Durchscheinende Gebäude gehören nicht zur festen Umgebung, sondern zu den bewegten Dingen. */
    visibleIn(view: Box): SceneItem[] {
        return this.items.filter((item) => !item.station?.fade && overlaps(item.box, view));
    }

    drawBuilding(c: Context, station: Station): void {
        const { signVersion } = this.info();
        const building = BUILDINGS[station.style];
        const paint = (context: Context) => {
            const info = this.info();
            building.paint(context, station, info);
            tint(context, info.palette.night);
            building.glow?.(context, station, info);
        };
        this.sprites.draw(c, { key: `building:${station.id}`, box: buildingBox(station), paint, version: signVersion }, 0, 0);
    }

    private treeItem({ x, y, size, variant }: Tree): SceneryItem {
        const step = Math.round(size / TREE_SIZE_STEP);
        const scale = step * TREE_SIZE_STEP;
        const box = TREE_BOX.map((edge) => edge * scale) as [number, number, number, number];
        const paint = (c: Context) => {
            c.scale(scale, scale);
            paintTree(c, variant);
            tint(c, this.info().palette.night);
        };
        const source = { key: `tree:${variant}:${step}`, box, paint };
        return { depth: y, box: offsetBox(box, x, y), draw: (c) => this.sprites.draw(c, source, x, y) };
    }

    private propItem({ x, y, kind }: Prop): SceneryItem {
        const { box, paint } = PROP_SPRITES[kind];
        const paintLit = (c: Context) => {
            const { t, palette } = this.info();
            paint(c, t);
            tint(c, palette.night);
            if (kind === 'lamp') lightLamp(c, palette.night);
        };
        return {
            depth: y,
            box: offsetBox(box, x, y),
            draw: (c) => this.sprites.draw(c, { key: `prop:${kind}`, box, paint: paintLit, version: this.info().signVersion }, x, y)
        };
    }
}
