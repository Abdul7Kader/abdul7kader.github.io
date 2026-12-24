import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export type LazyComponent<Props> = ComponentType<Props> & { preload: () => Promise<unknown> };

/** Komponente, deren Code erst geladen wird, wenn sie gebraucht wird (oder vorab mit preload). */
export function lazyComponent<Props extends object>(load: () => Promise<ComponentType<Props>>): LazyComponent<Props> {
    let loaded: ComponentType<Props> | undefined;
    const loadOnce = async () => (loaded ??= await load());
    function Lazy(props: Props) {
        const [Component, setComponent] = useState(() => loaded);
        useEffect(() => {
            if (!Component) void loadOnce().then((component) => setComponent(() => component));
        }, [Component]);
        return Component ? <Component {...props} /> : null;
    }
    return Object.assign(Lazy, { preload: loadOnce });
}
