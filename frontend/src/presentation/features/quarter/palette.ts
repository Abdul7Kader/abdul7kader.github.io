import type { Theme } from '#application/ports.ts';

export interface QuarterPalette {
    grass: string;
    grassTufts: string;
    plot: string;
    sand: string;
    road: string;
    curb: string;
    marking: string;
    /** Farbe, mit der die Szene nachts abgedunkelt wird */
    shade: string | null;
    title: string;
    titleBackground: string;
}

export const QUARTER_PALETTES: Record<Theme, QuarterPalette> = {
    light: {
        grass: '#8cce6c',
        grassTufts: '#7fc25f',
        plot: '#a3d98a',
        sand: '#ecd29b',
        road: '#c9ced8',
        curb: '#eef1f6',
        marking: '#ffffff',
        shade: null,
        title: '#16213f',
        titleBackground: 'rgba(255,255,255,0.82)'
    },
    dark: {
        grass: '#4d7d4a',
        grassTufts: '#456f42',
        plot: '#5c8a55',
        sand: '#b89d6a',
        road: '#5d6883',
        curb: '#76829e',
        marking: '#c9d1e6',
        shade: 'rgb(118,128,190)',
        title: '#e7ebf7',
        titleBackground: 'rgba(16,24,48,0.78)'
    }
};
