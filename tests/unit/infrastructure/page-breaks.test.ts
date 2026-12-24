import { describe, expect, it } from 'vitest';
import { splitIntoPages } from '#infrastructure/pdf/page-breaks.ts';

describe('Seitenumbruch im PDF', () => {
    it('bricht am letzten passenden Eintrag um', () => {
        expect(splitIntoPages(1500, 1000, [300, 800, 950, 1100])).toEqual([
            [0, 950],
            [950, 1500]
        ]);
    });
    it('schneidet hart, wenn sonst eine fast leere Seite entstünde', () => {
        expect(splitIntoPages(1500, 1000, [300])).toEqual([
            [0, 1000],
            [1000, 1500]
        ]);
    });
    it('lässt einen winzigen Rest weg', () => {
        expect(splitIntoPages(1003, 1000, [])).toEqual([[0, 1000]]);
    });
});
