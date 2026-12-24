// Unsichtbare Textebene des PDFs: macht den Text auswählbar und für Bewerbermanagement-Systeme lesbar.

export interface TextLine {
    text: string;
    top: number;
    left: number;
    right: number;
    height: number;
    fontSize: number;
}

const DEFAULT_FONT_SIZE = 12;
const SAME_LINE_TOLERANCE_PX = 3;
const LATIN1_END = 256;
/** Zeichen außerhalb von Latin-1, die die Standardschriften eines PDFs trotzdem kennen */
const EXTRA_CHARACTERS = '–—„“”‚‘’•…€™';
const WORD = /\S+/g;

export const toPdfCharacters = (text: string): string =>
    Array.from(text)
        .map((character) => {
            if (character === '→') return '->';
            return character.charCodeAt(0) < LATIN1_END || EXTRA_CHARACTERS.includes(character) ? character : '';
        })
        .join('');

function visibleTextNodes(root: HTMLElement): Text[] {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.data.trim() && node.parentElement && getComputedStyle(node.parentElement).visibility !== 'hidden') nodes.push(node);
    }
    return nodes;
}

/** Zeilen so, wie der Browser sie umbricht, mit ihrer Lage relativ zu root */
export function readTextLines(root: HTMLElement): TextLine[] {
    const origin = root.getBoundingClientRect();
    const range = document.createRange();
    const lines: TextLine[] = [];
    for (const node of visibleTextNodes(root)) {
        const fontSize = parseFloat(getComputedStyle(node.parentElement as Element).fontSize) || DEFAULT_FONT_SIZE;
        let line: TextLine | undefined;
        for (const word of node.data.matchAll(WORD)) {
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const box = range.getBoundingClientRect();
            if (!box.width) continue;
            const top = box.top - origin.top;
            const right = box.right - origin.left;
            if (line && Math.abs(line.top - top) < SAME_LINE_TOLERANCE_PX) {
                line.text += ` ${word[0]}`;
                line.right = right;
            } else {
                line = { text: word[0], top, left: box.left - origin.left, right, height: box.height, fontSize };
                lines.push(line);
            }
        }
    }
    return lines;
}
