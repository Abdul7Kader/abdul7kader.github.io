// Kontrastmessung nach WCAG 2.1 AA. Läuft vollständig im Browser, daher steckt alles in einer Funktion.
//
// Geprüft wird gegen die erste deckende Fläche hinter dem Text. Bei Karten mit Farbverlauf (GRADIENT_CARDS) zählt die ungünstigste
// Verlaufsfarbe. Bunte Knöpfe und Kopfzeilen, Bilder und die Spielwelt lassen sich so nicht berechnen und bleiben außen vor.

export function findLowContrast(): string[] {
    const GRADIENT_CARDS = '.timeline > li, .role-card, .pv-card, .cert, .vol, .gh-act, .ai-item, .fact, .hobby, .game-card';
    const IGNORED = '[aria-hidden="true"], svg, canvas, kbd';
    const EMOJI_ONLY = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u;
    const REQUIRED = { text: 4.5, large: 3 };
    const LARGE_PX = { regular: 24, bold: 18.66 };
    const OPAQUE = 0.99;
    const MIN_VISIBLE = 0.5;

    interface Color {
        r: number;
        g: number;
        b: number;
        a: number;
    }

    function parse(value: string): Color | null {
        const numbers = (value.match(/-?[\d.]+(e-?\d+)?/g) ?? []).map(Number);
        const [r = 0, g = 0, b = 0, a = 1] = numbers;
        if (value.startsWith('color(srgb')) return { r: r * 255, g: g * 255, b: b * 255, a }; // Ergebnis von color-mix()
        return value.startsWith('rgb') ? { r, g, b, a } : null;
    }
    function luminance({ r, g, b }: Color): number {
        const linear = (channel: number) => {
            const share = channel / 255;
            return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    }
    function blend(top: Color, bottom: Color): Color {
        const mix = (above: number, below: number) => above * top.a + below * (1 - top.a);
        return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: 1 };
    }
    function contrast(text: Color, background: Color): number {
        const [dark = 0, light = 0] = [luminance(blend(text, background)), luminance(background)].sort((one, two) => one - two);
        return (light + 0.05) / (dark + 0.05);
    }
    function* withParents(element: Element): Generator<Element> {
        for (let current: Element | null = element; current; current = current.parentElement) yield current;
    }

    /** Mögliche Hintergrundfarben; leer, wenn sie sich nicht berechnen lassen */
    function backgroundsOf(element: Element): Color[] {
        const layers: Color[] = [];
        for (const parent of withParents(element)) {
            const style = getComputedStyle(parent);
            if (style.filter !== 'none' && parent !== element) return [];
            if (style.backgroundImage !== 'none') {
                const stops = (style.backgroundImage.match(/(rgba?|color)\([^)]+\)/g) ?? []).map(parse).filter((color) => color !== null);
                const isComputable = !style.backgroundImage.includes('url(') && stops.every(({ a }) => a >= OPAQUE);
                return isComputable && !layers.length && parent.matches(GRADIENT_CARDS) ? stops : [];
            }
            const color = parse(style.backgroundColor);
            if (!color?.a) continue;
            layers.push(color);
            if (color.a >= OPAQUE) return [layers.reduceRight((below, above) => blend(above, below))];
        }
        return [];
    }
    function isVisible(element: Element): boolean {
        const { width, height, top, bottom } = element.getBoundingClientRect();
        if (!width || !height || bottom < 0 || top > innerHeight) return false;
        if (getComputedStyle(element).visibility === 'hidden') return false;
        const opacity = [...withParents(element)].reduce((product, parent) => product * Number(getComputedStyle(parent).opacity), 1);
        return opacity >= MIN_VISIBLE;
    }
    function requiredContrast(element: Element): number {
        const { fontSize, fontWeight } = getComputedStyle(element);
        const size = parseFloat(fontSize);
        const isLarge = size >= (Number(fontWeight) >= 700 ? LARGE_PX.bold : LARGE_PX.regular);
        // Leere Bewertungssterne sind eine Grafik, dafür genügt der kleinere Wert.
        return isLarge || element.matches('.off') ? REQUIRED.large : REQUIRED.text;
    }

    const problems = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const text = walker.currentNode.textContent?.trim() ?? '';
        const element = walker.currentNode.parentElement;
        if (!element || !text || EMOJI_ONLY.test(text) || element.closest(IGNORED) || !isVisible(element)) continue;
        const color = parse(getComputedStyle(element).color);
        const backgrounds = backgroundsOf(element);
        if (!color || !backgrounds.length) continue;
        const ratio = Math.min(...backgrounds.map((background) => contrast(color, background)));
        const required = requiredContrast(element);
        if (ratio < required)
            problems.add(
                `${ratio.toFixed(2)} statt ${required}: „${text.slice(0, 40)}“ (${element.tagName.toLowerCase()}.${element.className})`
            );
    }
    return [...problems];
}
