import type { SoundPlayer } from '#application/ports.ts';
import { pickRandom } from '#domain/random.ts';
import { SOUND_EFFECTS, type Tone } from './sound-effects.ts';

const MASTER_VOLUME = 0.5;
const SILENCE = 0.0001; // exponentielle Rampen vertragen keine Null
const ATTACK_S = 0.02;
const RELEASE_S = 0.05;
const SCHEDULE_AHEAD_S = 0.01;

/** Ruhige Begleitung: gehaltene Akkorde, darüber zufällige Töne einer Tonleiter ohne Missklänge */
const MUSIC = {
    volume: 0.9,
    fadeInS: 1.5,
    fadeOutS: 0.6,
    stepMs: 240,
    stepsPerChord: 16,
    noteChance: 0.55,
    scheduleAheadS: 0.05,
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    chords: [
        [130.81, 196.0, 261.63],
        [110.0, 164.81, 220.0],
        [146.83, 220.0, 293.66],
        [98.0, 146.83, 196.0]
    ],
    chordTone: { duration: 3.6, volume: 0.05 },
    note: { duration: 0.5, volume: 0.06, wave: 'triangle' }
} as const;

interface Output {
    context: AudioContext;
    master: GainNode;
    music: GainNode;
}

function playTone({ context }: Output, destination: AudioNode, tone: Tone, now: number): void {
    const { frequency, glideTo, start = 0, duration, wave = 'sine', volume } = tone;
    const begin = now + start;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, begin);
    if (glideTo) oscillator.frequency.exponentialRampToValueAtTime(glideTo, begin + duration);
    envelope.gain.setValueAtTime(SILENCE, begin);
    envelope.gain.exponentialRampToValueAtTime(volume, begin + Math.min(ATTACK_S, duration / 4));
    envelope.gain.exponentialRampToValueAtTime(SILENCE, begin + duration);
    oscillator.connect(envelope).connect(destination);
    oscillator.start(begin);
    oscillator.stop(begin + duration + RELEASE_S);
}

export function createWebAudioPlayer(): SoundPlayer {
    let output: Output | null = null;
    let musicTimer: ReturnType<typeof setInterval> | undefined;
    let musicStep = 0;

    /** Entsteht erst beim ersten Ton, denn vorher würde der Browser ihn ohnehin stumm schalten. */
    function openOutput(): Output | null {
        if (typeof AudioContext === 'undefined') return null;
        if (!output) {
            const context = new AudioContext();
            const master = new GainNode(context, { gain: MASTER_VOLUME });
            const music = new GainNode(context, { gain: 0 });
            master.connect(context.destination);
            music.connect(master);
            output = { context, master, music };
        }
        if (output.context.state === 'suspended') void output.context.resume();
        return output;
    }

    function fadeMusic({ context, music }: Output, volume: number, seconds: number): void {
        music.gain.cancelScheduledValues(context.currentTime);
        music.gain.linearRampToValueAtTime(volume, context.currentTime + seconds);
    }

    function playMusicStep(target: Output): void {
        const now = target.context.currentTime + MUSIC.scheduleAheadS;
        if (musicStep % MUSIC.stepsPerChord === 0) {
            const chord = MUSIC.chords[(musicStep / MUSIC.stepsPerChord) % MUSIC.chords.length] ?? [];
            for (const frequency of chord) playTone(target, target.music, { ...MUSIC.chordTone, frequency }, now);
        }
        if (Math.random() < MUSIC.noteChance) playTone(target, target.music, { ...MUSIC.note, frequency: pickRandom(MUSIC.scale) }, now);
        musicStep++;
    }

    return {
        unlock: () => {
            openOutput();
        },
        play(effect) {
            const target = openOutput();
            if (!target) return;
            const now = target.context.currentTime + SCHEDULE_AHEAD_S;
            for (const tone of SOUND_EFFECTS[effect]) playTone(target, target.master, tone, now);
        },
        startMusic() {
            const target = openOutput();
            if (!target) return;
            fadeMusic(target, MUSIC.volume, MUSIC.fadeInS);
            musicTimer ??= setInterval(() => playMusicStep(target), MUSIC.stepMs);
        },
        stopMusic() {
            if (output) fadeMusic(output, 0, MUSIC.fadeOutS);
            clearInterval(musicTimer);
            musicTimer = undefined;
        }
    };
}
