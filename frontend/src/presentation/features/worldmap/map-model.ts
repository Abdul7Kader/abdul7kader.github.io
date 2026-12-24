// Bereitet die Kartendaten auf: welche Länder bereist sind, welche Namen Platz haben, wo die Route verläuft.
import type { MapCountry, MapData } from '#shared/contracts/map.ts';
import type { MapView } from '#shared/map-views.ts';
import type { Language } from '#shared/languages.ts';
import { clamp, type Point } from '#domain/math.ts';

interface ViewSettings {
    /** Ab dieser Fläche (km²) wird ein nicht bereistes Land beschriftet */
    minAreaUnvisited: number;
    /** Kleinere Länder bekommen einen Punkt statt eines Namens */
    microStateArea: number;
    fontDivisor: number;
    /** Krümmung der Route und Größe ihrer Endpunkte */
    routeBend: number;
    pinScale: number;
    /** Schild „Heimat seit 2014“ anzeigen */
    homeTag: boolean;
}
export const VIEW_SETTINGS: Record<MapView, ViewSettings> = {
    europe: { minAreaUnvisited: 200_000, microStateArea: 6_000, fontDivisor: 52, routeBend: 30, pinScale: 1, homeTag: true },
    world: { minAreaUnvisited: 2_500_000, microStateArea: 60_000, fontDivisor: 150, routeBend: 6, pinScale: 0.5, homeTag: false }
};

/** Englische Namen in den Kartendaten */
const HOME = 'Germany';
const ORIGIN = 'Syria';
/** Namen aus dem Lebenslauf, die in der Karte anders heißen */
const ALIASES: Record<string, string> = {
    holland: 'netherlands',
    'the netherlands': 'netherlands',
    england: 'united kingdom',
    dubai: 'united arab emirates',
    'tschechische republik': 'czechia',
    'czech republic': 'czechia',
    türkiye: 'turkey'
};
const LABEL = {
    font: { visited: { min: 8.5, max: 15 }, other: { min: 8, max: 12 } },
    characterWidth: 0.56,
    lineHeight: 1.1,
    edgeMargin: 4,
    belowPin: 1.4
};

export type CountryStatus = 'home' | 'origin' | 'visited' | 'other';
export interface MapCountryView {
    country: MapCountry;
    name: string;
    status: CountryStatus;
    visited: boolean;
    isDot: boolean;
}
export interface MapLabel {
    text: string;
    x: number;
    y: number;
    fontSize: number;
    visited: boolean;
}
export interface MapModel {
    width: number;
    height: number;
    sphere: string | undefined;
    countries: MapCountryView[];
    labels: MapLabel[];
    home: Point | null;
    origin: Point | null;
    /** SVG-Pfad von der alten in die neue Heimat, grob wie 2014 über den Balkan */
    route: string | null;
    settings: ViewSettings;
}

type Box = [left: number, top: number, right: number, bottom: number];
const overlaps = (a: Box, b: Box): boolean => a[2] >= b[0] && a[0] <= b[2] && a[3] >= b[1] && a[1] <= b[3];
const toPoint = (country: MapCountry | undefined): Point | null => (country?.c ? { x: country.c[0], y: country.c[1] } : null);
const centerOf = (view: MapCountryView): Point | null => toPoint(view.country);

/** Große Länder zuerst; ein Name, der einen anderen überdecken würde, entfällt. */
function placeLabels(countries: MapCountryView[], map: MapData, settings: ViewSettings): MapLabel[] {
    const labels: MapLabel[] = [];
    const taken: Box[] = [];
    for (const view of countries.toSorted((a, b) => b.country.a - a.country.a)) {
        const center = centerOf(view);
        const minArea = view.visited ? settings.microStateArea : settings.minAreaUnvisited;
        if (!center || view.country.a < minArea) continue;
        const { min, max } = view.visited ? LABEL.font.visited : LABEL.font.other;
        const fontSize = clamp(Math.sqrt(view.country.a) / settings.fontDivisor, min, max);
        const halfWidth = (view.name.length * fontSize * LABEL.characterWidth) / 2;
        const halfHeight = (fontSize * LABEL.lineHeight) / 2;
        const box: Box = [center.x - halfWidth, center.y - halfHeight, center.x + halfWidth, center.y + halfHeight];
        const insideMap =
            box[0] >= LABEL.edgeMargin &&
            box[1] >= LABEL.edgeMargin &&
            box[2] <= map.w - LABEL.edgeMargin &&
            box[3] <= map.h - LABEL.edgeMargin;
        if (!insideMap || taken.some((other) => overlaps(box, other))) continue;
        taken.push(box);
        const offsetY = view.status === 'home' && settings.homeTag ? fontSize * LABEL.belowPin : 0;
        labels.push({ text: view.name, x: center.x, y: center.y + offsetY, fontSize, visited: view.visited });
    }
    return labels;
}

function buildRoute(origin: Point | null, home: Point | null, bend: number): string | null {
    if (!origin || !home) return null;
    const control = { x: (origin.x + home.x) / 2 - bend, y: Math.max(origin.y, home.y) + bend / 3 };
    return `M${origin.x},${origin.y} Q${control.x},${control.y} ${home.x},${home.y}`;
}

export function buildMapModel(map: MapData, view: MapView, visitedNames: readonly string[], language: Language): MapModel {
    const settings = VIEW_SETTINGS[view];
    const visitedKeys = new Set(visitedNames.map((name) => name.toLowerCase()).map((name) => ALIASES[name] ?? name));
    const countries = map.countries.map((country): MapCountryView => {
        const visited = visitedKeys.has(country.n.toLowerCase()) || visitedKeys.has(country.en.toLowerCase());
        const special = country.en === HOME ? 'home' : country.en === ORIGIN ? 'origin' : null;
        return {
            country,
            visited,
            name: language === 'en' ? country.en : country.n,
            status: special ?? (visited ? 'visited' : 'other'),
            isDot: visited && country.a < settings.microStateArea
        };
    });
    const pointOf = (name: string) => toPoint(map.countries.find((country) => country.en === name));
    const [home, origin] = [pointOf(HOME), pointOf(ORIGIN)];
    return {
        width: map.w,
        height: map.h,
        sphere: map.sphere,
        countries,
        home,
        origin,
        settings,
        labels: placeLabels(countries, map, settings),
        route: buildRoute(origin, home, settings.routeBend)
    };
}
