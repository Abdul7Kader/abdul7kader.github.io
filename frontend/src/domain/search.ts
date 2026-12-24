// Suche der Befehlspalette: findet auch ohne Akzente und Umlautpunkte („Uber“ findet „Über“).

export interface Searchable {
    title: string;
    subtitle: string;
    keywords: string;
    boost?: number;
}

const SCORE = { titleStart: 3, titleContains: 2, anywhere: 1 };
const COMBINING_MARKS = /\p{M}/gu;

export const normalize = (text: string): string => text.toLowerCase().normalize('NFD').replace(COMBINING_MARKS, '');

function score(item: Searchable, query: string): number {
    const title = normalize(item.title);
    let points = 0;
    if (title.startsWith(query)) points = SCORE.titleStart;
    else if (title.includes(query)) points = SCORE.titleContains;
    else if (normalize(`${item.subtitle} ${item.keywords}`).includes(query)) points = SCORE.anywhere;
    return points && points + (item.boost ?? 0);
}

/** Treffer, beste zuerst */
export function search<T extends Searchable>(items: readonly T[], query: string, limit: number): T[] {
    const normalized = normalize(query.trim());
    return items
        .map((item) => ({ item, points: score(item, normalized) }))
        .filter((hit) => hit.points > 0)
        .sort((a, b) => b.points - a.points)
        .slice(0, limit)
        .map((hit) => hit.item);
}

/** Text vor, in und nach der Fundstelle – zum Hervorheben */
export function splitAtMatch(text: string, query: string): [before: string, match: string, after: string] {
    const start = query ? normalize(text).indexOf(normalize(query)) : -1;
    if (start < 0) return [text, '', ''];
    const end = start + query.length;
    return [text.slice(0, start), text.slice(start, end), text.slice(end)];
}
