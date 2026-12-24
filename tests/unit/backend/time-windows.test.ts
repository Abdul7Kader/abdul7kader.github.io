import { describe, expect, it } from 'vitest';
import { monthsBefore, yearsSince } from '#backend/domain/time-windows.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('Zeitfenster', () => {
    it('schließen lückenlos aneinander an und bleiben unter einem Jahr', () => {
        const [start, end] = [new Date('2021-03-10T00:00:00Z'), new Date('2024-01-05T12:00:00Z')];
        const windows = yearsSince(start, end);
        expect(windows[0]?.[0]).toEqual(start);
        expect(windows.at(-1)?.[1]).toEqual(end);
        windows.forEach(([from, to], index) => {
            expect(to.getTime() - from.getTime()).toBeLessThanOrEqual(365 * DAY_MS);
            if (index) expect(from).toEqual(windows[index - 1]?.[1]);
        });
    });
    it('sind leer, wenn noch keine Zeit vergangen ist', () => {
        const now = new Date();
        expect(yearsSince(now, now)).toEqual([]);
    });
    it('monthsBefore verändert das übergebene Datum nicht', () => {
        const date = new Date('2026-05-15T00:00:00Z');
        expect(monthsBefore(date, 6).toISOString().slice(0, 7)).toBe('2025-11');
        expect(date.toISOString().slice(0, 7)).toBe('2026-05');
    });
});
