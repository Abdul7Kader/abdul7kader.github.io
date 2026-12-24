/** Vorrangwarteschlange (binärer Heap): pop() liefert immer den Eintrag mit der kleinsten Priorität. */
export class PriorityQueue<T> {
    private readonly heap: { priority: number; value: T }[] = [];

    push(priority: number, value: T): void {
        this.heap.push({ priority, value });
        this.siftUp(this.heap.length - 1);
    }

    pop(): T | undefined {
        const top = this.heap[0];
        const last = this.heap.pop();
        if (this.heap.length && last) {
            this.heap[0] = last;
            this.siftDown(0);
        }
        return top?.value;
    }

    private priorityAt(index: number): number {
        return this.heap[index]?.priority ?? Infinity;
    }

    private swap(a: number, b: number): void {
        const [first, second] = [this.heap[a], this.heap[b]];
        if (first && second) [this.heap[a], this.heap[b]] = [second, first];
    }

    private siftUp(index: number): void {
        const parent = (index - 1) >> 1;
        if (index === 0 || this.priorityAt(parent) <= this.priorityAt(index)) return;
        this.swap(index, parent);
        this.siftUp(parent);
    }

    private siftDown(index: number): void {
        const left = index * 2 + 1;
        const smallestChild = this.priorityAt(left + 1) < this.priorityAt(left) ? left + 1 : left;
        if (this.priorityAt(smallestChild) >= this.priorityAt(index)) return;
        this.swap(index, smallestChild);
        this.siftDown(smallestChild);
    }
}
