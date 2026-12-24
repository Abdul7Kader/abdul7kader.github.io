import { fillEllipse, fillPolygon, fillRoundedRect, type Context, type Coordinates } from '../../canvas/shapes.ts';
import type { Box } from '../geometry.ts';

const COLORS = { trunk: '#7a5235', shadow: 'rgba(25,55,20,0.24)', fruit: '#ff5d5d', pine: ['#2f7d4a', '#3a9158', '#47a465'] };
/** Laubkronen: Schatten, Mitte, Licht */
const CROWNS = {
    olive: ['#3f8f45', '#55a957', '#73c26a'],
    lime: ['#468f3e', '#5fa84a', '#80c45e'],
    teal: ['#3b8a55', '#4fa36a', '#6dbb80'],
    fruit: ['#3b8a55', '#4fa36a', '#6dbb80']
} as const;
const FRUIT_SPOTS: readonly Coordinates[] = [
    [-12, -40],
    [8, -55],
    [14, -38],
    [-2, -48]
];

export type TreeVariant = 'pine' | keyof typeof CROWNS;
export const TREE_VARIANTS = { leafy: ['olive', 'lime', 'teal'], fruit: 'fruit', pine: 'pine' } as const;

/** Umriss eines Baums der Größe 1 relativ zum Stamm-Fußpunkt */
export const TREE_BOX: Box = [-37, -100, 37, 13];
/** Größen liegen auf Stufen: So reichen wenige Vorlagen, die 1:1 kopiert werden. */
export const TREE_SIZE_STEP = 0.1;

/** Baum mit dem Stammfuß im Ursprung */
export function paintTree(c: Context, variant: TreeVariant): void {
    fillEllipse(c, COLORS.shadow, 8, 2, 26, 9);
    fillRoundedRect(c, COLORS.trunk, -5, -24, 10, 26, 3);
    if (variant === 'pine') {
        COLORS.pine.forEach((color, tier) => {
            const bottom = -22 - tier * 20,
                halfWidth = 34 - tier * 8;
            fillPolygon(c, color, [-halfWidth, bottom], [halfWidth, bottom], [0, bottom - 34]);
        });
        return;
    }
    const [shade, middle, light] = CROWNS[variant];
    fillEllipse(c, shade, 0, -44, 30, 26);
    fillEllipse(c, middle, -8, -52, 22, 20);
    fillEllipse(c, middle, 11, -48, 18, 17);
    fillEllipse(c, light, -6, -60, 13, 10);
    if (variant === 'fruit') for (const [x, y] of FRUIT_SPOTS) fillEllipse(c, COLORS.fruit, x, y, 3, 3);
}
