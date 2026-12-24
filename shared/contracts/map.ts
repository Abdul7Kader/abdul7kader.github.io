// Aufbau der Kartendaten (database/maps/*.json, erzeugt mit tools/build-maps).
import { z } from 'zod';

export const MAP_VIEWS = ['europe', 'world'] as const;
export type MapView = (typeof MAP_VIEWS)[number];

const point = z.tuple([z.number(), z.number()]);

export const mapSchema = z.strictObject({
    source: z.string(),
    w: z.number(),
    h: z.number(),
    /** Umriss der Erdkugel (nur Weltansicht) */
    sphere: z.string().optional(),
    countries: z.array(z.strictObject({
        /** deutscher und englischer Name */
        n: z.string(), en: z.string(),
        /** Umriss als SVG-Pfad */
        d: z.string(),
        /** Mittelpunkt in Kartenkoordinaten */
        c: point.nullable(),
        /** Fläche in km² (ungefähr) */
        a: z.number()
    }))
});

export type MapData = z.infer<typeof mapSchema>;
export type MapCountry = MapData['countries'][number];
