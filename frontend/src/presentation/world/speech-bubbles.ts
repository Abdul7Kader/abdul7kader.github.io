// Sprechblasen liegen als HTML über der Welt; so bleibt ihre Schrift scharf.
import { distance, type Point } from '#domain/math.ts';

/** So nah beieinander spricht immer nur eine Figur, sonst verdecken sich die Blasen. */
const CLEARANCE = 320;
const ABOVE_HEAD = 74;

interface Bubble {
    element: HTMLElement;
    until: number;
}

export class SpeechBubbles {
    private readonly bubbles = new Map<Point, Bubble>();
    private readonly container: HTMLElement;

    constructor(container: HTMLElement) {
        this.container = container;
    }

    /** speaker bewegt sich weiter; die Blase folgt ihm. until in Weltzeit */
    say(speaker: Point, text: string, until: number): void {
        for (const [other, bubble] of this.bubbles) if (distance(other.x, other.y, speaker.x, speaker.y) < CLEARANCE) this.hide(bubble);
        const bubble = this.bubbles.get(speaker) ?? this.create(speaker);
        bubble.element.textContent = text;
        bubble.element.classList.add('show');
        bubble.until = until;
    }

    update(time: number, toScreen: (point: Point) => Point): void {
        for (const [speaker, bubble] of this.bubbles) {
            if (time > bubble.until) {
                this.hide(bubble);
                continue;
            }
            const { x, y } = toScreen({ x: speaker.x, y: speaker.y - ABOVE_HEAD });
            bubble.element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
        }
    }

    private hide(bubble: Bubble): void {
        if (bubble.until === 0) return;
        bubble.until = 0;
        bubble.element.classList.remove('show');
    }

    private create(speaker: Point): Bubble {
        const element = document.createElement('div');
        element.className = 'bubble';
        this.container.append(element);
        const bubble = { element, until: 0 };
        this.bubbles.set(speaker, bubble);
        return bubble;
    }
}
