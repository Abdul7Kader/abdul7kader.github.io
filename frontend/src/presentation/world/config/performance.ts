// Stellschrauben für Rechenzeit und Bildrate. Gemessen mit tests/e2e/performance.ts.

export const PERFORMANCE = {
    maxPixelRatio: 1.5, // höchste Pixeldichte der Welt (Retina rechnet sonst die vierfache Fläche)
    minPixelRatio: 1, // so weit wird bei Überlast automatisch heruntergeregelt
    pixelRatioStep: 0.25,
    motionPixelRatio: 1, // Pixeldichte, solange die Kamera fährt (im Stand wieder volle Schärfe)
    motionSettleMs: 250, // so lange nach dem Anhalten, bevor wieder scharf gezeichnet wird
    idleFps: 15, // Bildrate, wenn nur Kleinigkeiten sich bewegen (Bewohner, Wasser, Wolken)
    previewFps: 24, // Vorschau hinter dem Startbildschirm
    slowFrameMs: 26, // gemessener Bildabstand, ab dem die Welt als überlastet gilt
    measuredFrames: 90, // so viele bewegte Bilder werden gemittelt, bevor heruntergeregelt wird
    wakeMs: 400, // nach einer Eingabe so lange mit voller Bildrate zeichnen
    groundResolutionDesktop: 1.25, // Auflösung der vorgerenderten Bodenebene (Pixel je Welteinheit)
    groundResolutionTouch: 1,
    groundTileSize: 256, // Bodenkachel in Welteinheiten
    maxGroundTiles: 56, // höchstens so viele Kacheln im Speicher
    staticMargin: 220, // Rand der statischen Ebene um den sichtbaren Ausschnitt (Welteinheiten)
    coverBlurPx: 6, // Unschärfe der angehaltenen Welt hinter Dialogen
    maxParticles: 600
};
