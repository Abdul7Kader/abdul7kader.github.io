// Größe, Zoom und Pixeldichte des sichtbaren Ausschnitts.
import { clamp } from '#domain/math.ts';
import { CAMERA } from '../config/layout.ts';
import { PERFORMANCE } from '../config/performance.ts';

export class Viewport {
    /** Fenstergröße in CSS-Pixeln */
    cssWidth = 0;
    cssHeight = 0;
    zoom = 1;
    pixelRatio = 1;
    private maxPixelRatio: number = PERFORMANCE.maxPixelRatio;
    private isMoving = false;

    constructor() {
        this.measure();
    }

    /** Gerätepixel je Welteinheit */
    get scale(): number {
        return this.pixelRatio * this.zoom;
    }
    /** Sichtbarer Ausschnitt in Welteinheiten */
    get width(): number {
        return this.cssWidth / this.zoom;
    }
    get height(): number {
        return this.cssHeight / this.zoom;
    }

    measure(): void {
        this.cssWidth = window.innerWidth;
        this.cssHeight = window.innerHeight;
        this.zoom = clamp(Math.sqrt(this.cssWidth * this.cssHeight) / CAMERA.zoomDivisor, CAMERA.minZoom, CAMERA.maxZoom);
        const sharp = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
        this.pixelRatio = this.isMoving ? Math.min(sharp, PERFORMANCE.motionPixelRatio) : sharp;
    }

    /**
     * Fährt die Kamera, wird mit geringerer Pixeldichte gezeichnet, im Stand wieder voll scharf.
     * Meldet, ob sich die Pixeldichte geändert hat.
     */
    setMoving(isMoving: boolean): boolean {
        const before = this.pixelRatio;
        this.isMoving = isMoving;
        this.measure();
        return this.pixelRatio !== before;
    }

    /** Bei Überlast die Schärfe schrittweise senken */
    reduceQuality(): void {
        this.maxPixelRatio = Math.max(PERFORMANCE.minPixelRatio, this.maxPixelRatio - PERFORMANCE.pixelRatioStep);
        this.measure();
    }
}
