// Klänge als Notenliste: Frequenz in Hz, Zeiten in Sekunden. Es gibt keine Audiodateien.
import type { SoundEffect } from '#application/ports.ts';

export interface Tone {
    frequency: number;
    /** Ende der Tonhöhe (für gleitende Töne) */
    glideTo?: number;
    start?: number;
    duration: number;
    wave?: OscillatorType;
    volume: number;
}

/** Tonfolge mit gleichem Klang */
const melody = (frequencies: number[], spacing: number, duration: number, wave: OscillatorType, volume: number): Tone[] =>
    frequencies.map((frequency, i) => ({ frequency, start: i * spacing, duration, wave, volume }));

const FANFARE = [523, 659, 784, 659, 784, 1047];
const FANFARE_LAST_NOTE_S = 0.6;

export const SOUND_EFFECTS: Record<SoundEffect, readonly Tone[]> = {
    click: [{ frequency: 660, duration: 0.07, wave: 'triangle', volume: 0.06 }],
    coin: [
        { frequency: 988, duration: 0.08, wave: 'square', volume: 0.04 },
        { frequency: 1319, start: 0.07, duration: 0.18, wave: 'square', volume: 0.04 }
    ],
    open: [
        { frequency: 392, duration: 0.12, volume: 0.08 },
        { frequency: 523, start: 0.08, duration: 0.16, volume: 0.08 }
    ],
    good: [
        { frequency: 523, duration: 0.1, wave: 'triangle', volume: 0.1 },
        { frequency: 784, start: 0.08, duration: 0.16, wave: 'triangle', volume: 0.1 }
    ],
    bad: [{ frequency: 220, glideTo: 160, duration: 0.18, wave: 'sawtooth', volume: 0.035 }],
    pop: [{ frequency: 300, glideTo: 900, duration: 0.09, wave: 'triangle', volume: 0.1 }],
    whoosh: [{ frequency: 200, glideTo: 800, duration: 0.35, volume: 0.06 }],
    badge: melody([523, 659, 784, 1047], 0.09, 0.22, 'triangle', 0.09),
    bonus: melody([784, 988, 1175, 1568], 0.05, 0.12, 'square', 0.035),
    combo: [
        ...melody([659, 988], 0.06, 0.08, 'triangle', 0.09),
        { frequency: 1319, start: 0.12, duration: 0.18, wave: 'triangle', volume: 0.09 }
    ],
    count: [{ frequency: 440, duration: 0.12, wave: 'square', volume: 0.04 }],
    go: [{ frequency: 880, duration: 0.3, wave: 'square', volume: 0.05 }],
    tick: [{ frequency: 1046, duration: 0.05, wave: 'square', volume: 0.03 }],
    slice: [{ frequency: 1400, glideTo: 500, duration: 0.09, wave: 'sawtooth', volume: 0.025 }],
    boom: [
        { frequency: 160, glideTo: 40, duration: 0.4, wave: 'sawtooth', volume: 0.07 },
        { frequency: 90, glideTo: 30, duration: 0.5, wave: 'square', volume: 0.05 }
    ],
    perfect: [
        { frequency: 1047, duration: 0.1, wave: 'triangle', volume: 0.1 },
        { frequency: 1568, start: 0.07, duration: 0.2, wave: 'triangle', volume: 0.09 }
    ],
    thud: [{ frequency: 140, glideTo: 70, duration: 0.12, wave: 'triangle', volume: 0.12 }],
    star0: [{ frequency: 784, duration: 0.18, wave: 'triangle', volume: 0.1 }],
    star1: [{ frequency: 988, duration: 0.18, wave: 'triangle', volume: 0.1 }],
    star2: [
        { frequency: 1175, duration: 0.3, wave: 'triangle', volume: 0.1 },
        { frequency: 1568, start: 0.08, duration: 0.35, wave: 'triangle', volume: 0.06 }
    ],
    fanfare: melody(FANFARE, 0.12, 0.16, 'triangle', 0.1).map((tone, i) =>
        i === FANFARE.length - 1 ? { ...tone, duration: FANFARE_LAST_NOTE_S } : tone
    )
};
