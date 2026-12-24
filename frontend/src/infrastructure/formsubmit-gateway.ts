// Versand des Kontaktformulars. GitHub Pages kann keine Nachrichten annehmen, deshalb leitet FormSubmit sie per E-Mail weiter.
import type { ContactGateway } from '#application/ports.ts';

const ENDPOINT = 'https://formsubmit.co/ajax/';
const EMPTY = '–';
/** Zieladresse, rückwärts und kodiert: hält einfache Adress-Sammler ab, ist aber kein Geheimnis. */
const ENCODED_ADDRESS = '==QbvNmLslWYtdGQ1kTauV3biF2cuIXZkF2auwWdkJWY';

const decodeAddress = (): string => atob(ENCODED_ADDRESS.split('').reverse().join(''));

export function createFormSubmitGateway(): ContactGateway {
    return {
        fallbackAddress: decodeAddress,
        async send(message, formAlias) {
            const response = await fetch(ENDPOINT + encodeURIComponent(formAlias || decodeAddress()), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    name: message.name,
                    email: message.email,
                    unternehmen: message.company || EMPTY,
                    telefon: message.phone || EMPTY,
                    nachricht: message.message,
                    _subject: message.subject,
                    _replyto: message.email,
                    _template: 'table',
                    _captcha: 'false'
                })
            });
            // Manche Antworten sind kein JSON – dann zählt nur der HTTP-Status.
            const result = (await response.json().catch(() => ({}))) as { success?: unknown; message?: string };
            if (!response.ok || String(result.success) === 'false')
                throw new Error(result.message ?? `FormSubmit antwortet mit ${response.status}`);
        }
    };
}
