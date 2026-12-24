// Erzeugt database/maps/europe.json und world.json aus Natural Earth (gemeinfrei, über das Paket world-atlas).
//   cd tools/build-maps && npm install && npm run build
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoEqualEarth, geoPath } from 'd3-geo';
import countryNames from 'i18n-iso-countries';
import { feature } from 'topojson-client';
import { presimplify, quantile, simplify } from 'topojson-simplify';
import { FULL_ENGLISH_NAMES, GERMAN_NAMES, SHORT_NAMES } from './names.js';

const require = createRequire(import.meta.url);
const OUTPUT_DIR = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../database/maps'));
const EARTH_RADIUS_KM = 6371;
const PATH_DIGITS = 1;

const EUROPE = {
    width: 1000,
    height: 760,
    margin: 12,
    center: [10.4, 51.2], // Deutschland
    /** Diese Punkte müssen auf die Karte passen: Marokko, Irak, Nordkap, Nordafrika, Island [Länge, Breite] */
    visiblePoints: [
        [-13, 28],
        [46, 31],
        [25, 71.5],
        [10, 24],
        [-24, 64]
    ],
    /** Anteil der Grenzpunkte, die beim Vereinfachen wegfallen */
    simplification: 0.42,
    /** Verschwinden beim Vereinfachen, deshalb aus den genauen Daten */
    smallStates: ['Liechtenstein', 'Luxembourg', 'Malta', 'Andorra', 'Monaco', 'San Marino', 'Vatican'],
    smallStateArea: 100
};
const WORLD = { width: 1000, height: 500, margin: 6 };

const readAtlas = (resolution) => JSON.parse(readFileSync(require.resolve(`world-atlas/countries-${resolution}.json`), 'utf8'));
const countriesIn = (topology) => feature(topology, topology.objects.countries).features;
const areaInKm2 = (country) => Math.round(geoArea(country) * EARTH_RADIUS_KM ** 2);
const centerOf = (projection, country) => projection(geoCentroid(country))?.map(Math.round) ?? null;

function createEuropeProjection() {
    const { width, height, margin, center, visiblePoints } = EUROPE;
    const projection = geoAzimuthalEqualArea()
        .rotate(center.map((degrees) => -degrees))
        .scale(1)
        .translate([0, 0]);
    const reach = (axis) => Math.max(...visiblePoints.map((point) => Math.abs(projection(point)[axis])));
    const scale = Math.min((width / 2 - margin) / reach(0), (height / 2 - margin) / reach(1));
    return projection
        .scale(scale)
        .translate([width / 2, height / 2])
        .clipExtent([
            [0, 0],
            [width, height]
        ]);
}

function buildEurope() {
    const { width, height, simplification, smallStates, smallStateArea } = EUROPE;
    const topology = presimplify(readAtlas('50m'));
    const exact = countriesIn(readAtlas('50m'));
    const projection = createEuropeProjection();
    const toPath = geoPath(projection).digits(PATH_DIGITS);
    const describe = (name, outline, country, area) => ({
        n: GERMAN_NAMES[name] ?? name,
        en: FULL_ENGLISH_NAMES[name] ?? name,
        d: outline,
        c: centerOf(projection, country),
        a: area
    });

    const countries = new Map();
    countriesIn(simplify(topology, quantile(topology, simplification))).forEach((country, index) => {
        const { name } = country.properties;
        const outline = toPath(country);
        if (outline) countries.set(name, describe(name, outline, exact[index], areaInKm2(exact[index])));
    });
    for (const name of smallStates) {
        const country = exact.find(({ properties }) => properties.name === name);
        const known = countries.get(name);
        countries.set(name, known ? { ...known, d: toPath(country) } : describe(name, toPath(country), country, smallStateArea));
    }
    return {
        source: 'Natural Earth 1:50m (public domain) via world-atlas; equal-area projection centred on Germany. Generated – do not edit.',
        w: width,
        h: height,
        countries: [...countries.values()]
    };
}

function buildWorld() {
    const { width, height, margin } = WORLD;
    for (const language of ['de', 'en']) countryNames.registerLocale(require(`i18n-iso-countries/langs/${language}.json`));
    const projection = geoEqualEarth().fitExtent(
        [
            [margin, margin],
            [width - margin, height - margin]
        ],
        { type: 'Sphere' }
    );
    const toPath = geoPath(projection).digits(PATH_DIGITS);
    const nameOf = (country, language) => {
        const code = country.id && countryNames.numericToAlpha2(country.id);
        const name = code && (SHORT_NAMES[language][code] ?? countryNames.getName(code, language, { select: 'alias' }));
        return name || country.properties.name;
    };
    const countries = countriesIn(readAtlas('110m'))
        .filter((country) => toPath(country))
        .map((country) => ({
            n: nameOf(country, 'de'),
            en: nameOf(country, 'en'),
            d: toPath(country),
            c: centerOf(projection, country),
            a: areaInKm2(country)
        }));
    return {
        source: 'Natural Earth 1:110m (public domain) via world-atlas; Equal Earth projection. Generated – do not edit.',
        w: width,
        h: height,
        sphere: toPath({ type: 'Sphere' }),
        countries
    };
}

for (const [name, map] of Object.entries({ europe: buildEurope(), world: buildWorld() })) {
    const file = path.join(OUTPUT_DIR, `${name}.json`);
    writeFileSync(file, `${JSON.stringify(map)}\n`);
    console.log(`${file}: ${map.countries.length} Länder`);
}
