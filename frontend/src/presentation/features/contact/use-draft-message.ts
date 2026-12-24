import { useEffect, useRef, useState } from 'preact/hooks';
import { useI18n } from '../../app-context.ts';

/** Nachricht mit Anrede. Ein Thema ersetzt nur den Entwurf – selbst Geschriebenes bleibt immer stehen. */
export function useDraftMessage(question = '') {
    const { t } = useI18n();
    const compose = (body: string) => `${t('contact.greeting')}\n\n${body}`;
    const [message, setMessage] = useState(() => compose(question));
    const [lastDraft, setLastDraft] = useState(message);
    const [topic, setTopic] = useState<string | null>(null);
    const textarea = useRef<HTMLTextAreaElement>(null);
    const isUntouched = message.trim() === lastDraft.trim();

    // Nach dem Wechsel des Themas gleich hinter dem Entwurf weiterschreiben
    useEffect(() => {
        if (!topic || !isUntouched) return;
        textarea.current?.focus({ preventScroll: true });
        textarea.current?.setSelectionRange(message.length, message.length);
    }, [topic]);

    return {
        message,
        setMessage,
        topic,
        textarea,
        chooseTopic(label: string, text: string) {
            setTopic(label);
            if (!isUntouched) return;
            setMessage(compose(text));
            setLastDraft(compose(text));
        }
    };
}
