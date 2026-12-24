// Kurze Meldungen oben in der Mitte, z. B. „Alle Kapitel entdeckt“
import { useEffect, useState } from 'preact/hooks';
import type { VisibleNotification } from '#application/notifications.ts';
import { useApp, useStore } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';

const FADE_MS = 450; // so lange dauert der Übergang in hud.css
const SYMBOLS = { star: '⭐', trophy: '🏆', check: <Icon name="check" /> };

function Toast({ notification }: { notification: VisibleNotification }) {
    const { notifications } = useApp().services;
    const { key, icon, kicker, title, golden, durationMs } = notification;
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const timers = [
            setTimeout(() => setVisible(true)),
            setTimeout(() => setVisible(false), durationMs),
            setTimeout(() => notifications.dismiss(key), durationMs + FADE_MS)
        ];
        return () => timers.forEach(clearTimeout);
    }, [key]);
    return (
        <div class={`toast ${golden ? 'gold' : ''} ${visible ? 'show' : ''}`}>
            <span class="t-ic">{SYMBOLS[icon]}</span>
            <span>
                <small>{kicker}</small>
                <strong>{title}</strong>
            </span>
        </div>
    );
}

export function Toasts() {
    const visible = useStore(useApp().services.notifications);
    return (
        <div id="toasts" aria-live="polite">
            {visible.map((notification) => (
                <Toast key={notification.key} notification={notification} />
            ))}
        </div>
    );
}
