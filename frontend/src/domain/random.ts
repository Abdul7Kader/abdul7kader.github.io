export type RandomSource = () => number;

/** Zufall mit festem Startwert (Mulberry32): Die Welt sieht bei jedem Besuch gleich aus. */
export function seededRandom(seed: number): RandomSource {
    const UINT32_RANGE = 2 ** 32;
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let mixed = state;
        mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
        return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
    };
}

export const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);
export const pickRandom = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;

export function shuffled<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j] as T, result[i] as T];
    }
    return result;
}

const HUE_DEGREES = 360;
/** Immer derselbe Farbton (0–359) für denselben Namen */
export function hueOf(name: string): number {
    let hue = 0;
    for (const character of name) hue = (hue * 31 + character.charCodeAt(0)) % HUE_DEGREES;
    return hue;
}
