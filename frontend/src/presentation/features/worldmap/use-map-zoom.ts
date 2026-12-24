// Zoom der Karte: Das SVG wird breiter, sein Rahmen scrollt. Bedienung über Knöpfe, Strg + Mausrad oder zwei Finger.
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { clamp, distance, type Point } from '#domain/math.ts';
import type { MapModel } from './map-model.ts';

const ZOOM = { step: 1.5, wheelStep: 1.12, max: 4 };
/** Auf schmalen Bildschirmen ist die Karte breiter als der Rahmen, damit Namen lesbar bleiben. */
const MOBILE = { breakpoint: 700, minWidth: 760 };

class MapZoom {
    private level = 1;
    private readonly scroller: HTMLElement;
    private readonly svg: SVGSVGElement;
    private readonly model: MapModel;
    private readonly wideOnMobile: boolean;

    constructor(scroller: HTMLElement, svg: SVGSVGElement, model: MapModel, wideOnMobile: boolean) {
        this.scroller = scroller;
        this.svg = svg;
        this.model = model;
        this.wideOnMobile = wideOnMobile;
    }

    get zoomLevel(): number {
        return this.level;
    }

    /** Ganze Karte; Europa bleibt dabei auf Deutschland zentriert. */
    reset(): void {
        this.level = 1;
        this.apply(this.model.sphere ? this.mapCenter : (this.model.home ?? this.mapCenter));
    }

    zoomTo(level: number): void {
        const focus = this.level === 1 ? (this.model.home ?? this.mapCenter) : this.visibleCenter;
        this.level = clamp(level, 1, ZOOM.max);
        this.apply(focus);
    }

    private get mapCenter(): Point {
        return { x: this.model.width / 2, y: this.model.height / 2 };
    }

    private get visibleCenter(): Point {
        const { scroller, svg, model } = this;
        return {
            x: ((scroller.scrollLeft + scroller.clientWidth / 2) / svg.clientWidth) * model.width,
            y: ((scroller.scrollTop + scroller.clientHeight / 2) / svg.clientHeight) * model.height
        };
    }

    private apply(focus: Point): void {
        const { scroller, svg, model } = this;
        const minWidth = this.wideOnMobile && window.innerWidth < MOBILE.breakpoint ? MOBILE.minWidth : 0;
        svg.style.width = `${Math.round(Math.max(scroller.clientWidth, minWidth) * this.level)}px`;
        requestAnimationFrame(() => {
            scroller.scrollLeft = (focus.x / model.width) * svg.clientWidth - scroller.clientWidth / 2;
            scroller.scrollTop = (focus.y / model.height) * svg.clientHeight - scroller.clientHeight / 2;
        });
    }
}

/** Zwei Finger und Strg + Mausrad (so melden Touchpads die Zoom-Geste); normales Scrollen gehört dem Dialog. */
function listenForGestures(scroller: HTMLElement, zoom: MapZoom, signal: AbortSignal): void {
    const touches = new Map<number, PointerEvent>();
    let pinch: { distance: number; level: number } | null = null;
    const spread = () => {
        const [a, b] = [...touches.values()];
        return a && b ? distance(a.clientX, a.clientY, b.clientX, b.clientY) : 0;
    };
    const release = (event: PointerEvent) => {
        touches.delete(event.pointerId);
        pinch = null;
    };

    scroller.addEventListener(
        'wheel',
        (event) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            zoom.zoomTo(zoom.zoomLevel * (event.deltaY < 0 ? ZOOM.wheelStep : 1 / ZOOM.wheelStep));
        },
        { passive: false, signal }
    );
    scroller.addEventListener(
        'pointerdown',
        (event) => {
            if (event.pointerType === 'touch') touches.set(event.pointerId, event);
        },
        { signal }
    );
    scroller.addEventListener(
        'pointermove',
        (event) => {
            if (!touches.has(event.pointerId)) return;
            touches.set(event.pointerId, event);
            if (touches.size !== 2) return;
            pinch ??= { distance: spread(), level: zoom.zoomLevel };
            zoom.zoomTo((pinch.level * spread()) / pinch.distance);
        },
        { signal }
    );
    scroller.addEventListener('pointerup', release, { signal });
    scroller.addEventListener('pointercancel', release, { signal });
}

export function useMapZoom(model: MapModel | null, hasTouch: boolean) {
    const scroller = useRef<HTMLDivElement>(null);
    const svg = useRef<SVGSVGElement>(null);
    const zoom = useRef<MapZoom | null>(null);

    useEffect(() => {
        const frame = scroller.current;
        if (!frame || !svg.current || !model) return undefined;
        const mapZoom = new MapZoom(frame, svg.current, model, hasTouch);
        zoom.current = mapZoom;
        const listeners = new AbortController();
        listenForGestures(frame, mapZoom, listeners.signal);
        let width = 0;
        const resize = new ResizeObserver(() => {
            if (frame.clientWidth === width) return;
            width = frame.clientWidth;
            mapZoom.reset();
        });
        resize.observe(frame);
        return () => {
            listeners.abort();
            resize.disconnect();
        };
    }, [model]);

    return useMemo(
        () => ({
            scroller,
            svg,
            reset: () => zoom.current?.reset(),
            zoomIn: () => zoom.current?.zoomTo(zoom.current.zoomLevel * ZOOM.step),
            zoomOut: () => zoom.current?.zoomTo(zoom.current.zoomLevel / ZOOM.step)
        }),
        []
    );
}
