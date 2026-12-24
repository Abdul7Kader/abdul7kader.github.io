import { createStore, type ReadableStore } from './store.ts';
import type { SettingsStorage, SoundEffect, SoundPlayer } from './ports.ts';

export interface SoundState {
    sound: boolean;
    music: boolean;
}

export interface SoundService extends ReadableStore<SoundState> {
    play: (effect: SoundEffect) => void;
    unlock: () => void;
    toggleSound: () => void;
    toggleMusic: () => void;
}

/** Effekte sind anfangs an (leise), Musik ist aus. */
export function createSoundService(player: SoundPlayer, storage: SettingsStorage): SoundService {
    const store = createStore<SoundState>({ sound: storage.load('sound') ?? true, music: storage.load('music') ?? false });
    const play = (effect: SoundEffect) => {
        if (store.get().sound) player.play(effect);
    };
    return {
        get: store.get,
        subscribe: store.subscribe,
        play,
        unlock() {
            player.unlock();
            if (store.get().music) player.startMusic();
        },
        toggleSound() {
            const sound = !store.get().sound;
            storage.save('sound', sound);
            store.set({ ...store.get(), sound });
            play('click');
        },
        toggleMusic() {
            const music = !store.get().music;
            storage.save('music', music);
            store.set({ ...store.get(), music });
            if (music) player.startMusic();
            else player.stopMusic();
        }
    };
}
