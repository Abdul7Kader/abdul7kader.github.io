import { describe, expect, it } from 'vitest';
import { mergeTranslation } from '#backend/domain/merge-translation.ts';

describe('mergeTranslation', () => {
    it('ergänzt fehlende und leere Felder aus der Grundsprache', () => {
        expect(mergeTranslation({ title: 'Hallo', city: 'Dortmund', note: 'gut' }, { title: 'Hello', note: '' })).toEqual({
            title: 'Hello',
            city: 'Dortmund',
            note: 'gut'
        });
    });
    it('führt verschachtelte Objekte zusammen', () => {
        expect(mergeTranslation({ lab: { title: 'Labor', icon: 'chip' } }, { lab: { title: 'Lab' } })).toEqual({
            lab: { title: 'Lab', icon: 'chip' }
        });
    });
    it('ersetzt Listen als Ganzes', () => {
        expect(mergeTranslation({ items: ['a', 'b'] }, { items: ['c'] })).toEqual({ items: ['c'] });
    });
    it('behält falsche und Null-Werte der Übersetzung, die etwas aussagen', () => {
        expect(mergeTranslation({ done: true, amount: 3 }, { done: false, amount: 0 })).toEqual({ done: false, amount: 0 });
    });
});
