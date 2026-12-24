// Fertiges Bild der unbeweglichen Umgebung. Solange die Kamera in seinem Rand bleibt, wird es nur kopiert.
import { get2d, type Context } from '../../canvas/shapes.ts';
import type { WorldPalette } from '../config/palette.ts';
import { PERFORMANCE } from '../config/performance.ts';
import type { Box } from '../geometry.ts';
import type { WorldState } from '../state.ts';
import type { GroundLayer } from './ground-layer.ts';
import type { Scenery } from './scenery.ts';
import type { Viewport } from './viewport.ts';

const contains = (outer: Box, inner: Box): boolean =>
    inner[0] >= outer[0] && inner[1] >= outer[1] && inner[2] <= outer[2] && inner[3] <= outer[3];

export class Backdrop {
    private readonly canvas = document.createElement('canvas');
    private readonly context = get2d(this.canvas);
    private area: Box | null = null;
    private fadedStations = '';
    private readonly state: WorldState;
    private readonly viewport: Viewport;
    private readonly ground: GroundLayer;
    private readonly scenery: Scenery;

    constructor(state: WorldState, viewport: Viewport, ground: GroundLayer, scenery: Scenery) {
        this.state = state;
        this.viewport = viewport;
        this.ground = ground;
        this.scenery = scenery;
    }

    invalidate(): void {
        this.area = null;
    }

    /** Kopiert die Umgebung; left/top = Kamera in Gerätepixeln */
    draw(c: Context, view: Box, left: number, top: number, palette: WorldPalette): void {
        const { scale } = this.viewport;
        const fadedStations = this.state.stations.map(({ fade }) => (fade > 0 ? 1 : 0)).join('');
        if (!this.area || !contains(this.area, view) || fadedStations !== this.fadedStations) {
            this.fadedStations = fadedStations;
            this.paint(view, palette);
        }
        const [areaLeft, areaTop] = this.area ?? view;
        c.drawImage(this.canvas, Math.round(areaLeft * scale) - left, Math.round(areaTop * scale) - top);
    }

    private paint([left, top, right, bottom]: Box, palette: WorldPalette): void {
        const { staticMargin: margin } = PERFORMANCE;
        const { scale } = this.viewport;
        const area: Box = [left - margin, top - margin, right + margin, bottom + margin];
        const [x, y, endX, endY] = area.map((edge) => Math.round(edge * scale)) as [number, number, number, number];
        const { canvas, context: c } = this;
        if (canvas.width !== endX - x || canvas.height !== endY - y) {
            canvas.width = endX - x;
            canvas.height = endY - y;
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = palette.void;
        c.fillRect(0, 0, canvas.width, canvas.height);
        this.ground.draw(c, area, scale, x, y);
        c.setTransform(scale, 0, 0, scale, -x, -y);
        for (const item of this.scenery.visibleIn(area)) item.draw(c);
        this.area = area;
    }
}
