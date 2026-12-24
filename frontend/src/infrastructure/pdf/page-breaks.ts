// Seitenumbrüche liegen nur zwischen Einträgen, nie mitten in einem.

/** Elemente, vor und nach denen umgebrochen werden darf (Klassen des kompakten Lebenslaufs) */
const BREAKABLE =
    '.cv-tl > li, .cv-bullets > li, .cv-projects li, .cv-strengths, .cv-glance, .cv-summary, .cv-head, .cv-dl dd, .cv-lang, h2, h4, .cv-chips, .cv-note, .cv-travel, .cv-plain li, p';
const CLEARANCE_PX = 2;
/** So voll muss eine Seite mindestens sein. */
const MIN_FILL = 0.55;
/** Bleibt weniger übrig, lohnt keine weitere Seite. */
const NEGLIGIBLE_REST_PX = 4;

export function findBreakPoints(root: HTMLElement): number[] {
    const origin = root.getBoundingClientRect().top;
    const points = new Set<number>();
    for (const element of root.querySelectorAll(BREAKABLE)) {
        const box = element.getBoundingClientRect();
        points.add(Math.round(box.bottom - origin + CLEARANCE_PX));
        points.add(Math.round(box.top - origin - CLEARANCE_PX));
    }
    return [...points].sort((a, b) => a - b);
}

/** Teilt die Gesamthöhe in Seiten: [von, bis] in CSS-Pixeln */
export function splitIntoPages(totalHeight: number, pageHeight: number, breakPoints: readonly number[]): [from: number, to: number][] {
    const pages: [number, number][] = [];
    let from = 0;
    while (from < totalHeight - NEGLIGIBLE_REST_PX) {
        const limit = Math.min(totalHeight, from + pageHeight);
        const earliest = from + pageHeight * MIN_FILL;
        const to = limit === totalHeight ? limit : (breakPoints.findLast((point) => point > earliest && point <= limit) ?? limit);
        pages.push([from, to]);
        from = to;
    }
    return pages;
}
