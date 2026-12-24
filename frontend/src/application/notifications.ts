import { createStore, type ReadableStore } from './store.ts';

export interface Notification {
    icon: 'star' | 'trophy' | 'check';
    kicker: string;
    title: string;
    golden?: boolean;
    durationMs: number;
}
export interface VisibleNotification extends Notification {
    key: number;
}

const MAX_VISIBLE = 3;

export interface NotificationService extends ReadableStore<readonly VisibleNotification[]> {
    show: (notification: Notification) => void;
    dismiss: (key: number) => void;
}

export function createNotificationService(): NotificationService {
    const store = createStore<readonly VisibleNotification[]>([]);
    let lastKey = 0;
    return {
        get: store.get,
        subscribe: store.subscribe,
        show: (notification) => store.update((visible) => [...visible, { ...notification, key: ++lastKey }].slice(-MAX_VISIBLE)),
        dismiss: (key) => store.update((visible) => visible.filter((notification) => notification.key !== key))
    };
}
