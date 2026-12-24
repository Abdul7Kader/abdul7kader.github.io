import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CONTACT_LIMITS, findContactProblem, type ContactProblem, type ContactRequest } from '#domain/contact.ts';
import type { TextKey } from '#application/i18n/text-keys.ts';
import { useApp, useI18n, useResume } from '../../app-context.ts';
import { ExternalLink } from '../../components/external-link.tsx';
import { Icon } from '../../components/icon.tsx';
import { useDraftMessage } from './use-draft-message.ts';

const PROBLEM_TEXT: Record<ContactProblem['reason'], TextKey> = {
    required: 'contact.errRequired',
    email: 'contact.errEmail',
    consent: 'contact.errConsent'
};
const MESSAGE_ROWS = 6;
/** Für Menschen unsichtbares Feld. Ist es ausgefüllt, war es ein Programm. */
const HONEYPOT = '_honey';

type Status = 'editing' | 'sending' | 'failed';

const Field = ({ label, children }: { label: ComponentChildren; children: ComponentChildren }) => (
    <label class="cf-f">
        <span>{label}</span>
        {children}
    </label>
);

function readRequest(form: HTMLFormElement): ContactRequest {
    const data = new FormData(form);
    const read = (name: keyof ContactRequest) => {
        const value = data.get(name);
        return typeof value === 'string' ? value : '';
    };
    return { name: read('name'), email: read('email'), company: read('company'), phone: read('phone'), message: read('message') };
}

function SendError({ request }: { request: ContactRequest }) {
    const { contact } = useApp().services;
    const { t } = useI18n();
    const mail = contact.mailtoLink(request, t('contact.subject'), t('contact.phoneShort'));
    return (
        <p class="cf-err" role="alert">
            {t('contact.errSend')}
            {mail && (
                <>
                    {' '}
                    {t('contact.orWrite')} <a href={mail}>{t('contact.openMail')}</a>
                </>
            )}
            .
        </p>
    );
}

export function ContactForm({ question, onSent }: { question?: string; onSent: () => void }) {
    const {
        services: { contact, progress, sound }
    } = useApp();
    const { t, language } = useI18n();
    const { resume } = useResume();
    const [company] = useState(() => progress.get().company);
    const [status, setStatus] = useState<Status>('editing');
    const [problem, setProblem] = useState<ContactProblem | null>(null);
    const [lastRequest, setLastRequest] = useState<ContactRequest | null>(null);
    const form = useRef<HTMLFormElement>(null);
    const firstField = useRef<HTMLInputElement>(null);
    const draft = useDraftMessage(question);
    useEffect(() => firstField.current?.focus({ preventScroll: true }), []);

    const submit = async (event: SubmitEvent) => {
        event.preventDefault();
        const element = form.current;
        if (!element || new FormData(element).get(HONEYPOT)) return;
        const request = readRequest(element);
        const found = findContactProblem(request, new FormData(element).has('consent'));
        setProblem(found);
        setStatus('editing');
        if (found) {
            element.querySelector<HTMLElement>(`[name="${found.field}"]`)?.focus();
            return;
        }
        setLastRequest(request);
        setStatus('sending');
        try {
            await contact.send(request, t('contact.subject'));
            onSent();
        } catch {
            setStatus('failed');
        }
    };

    return (
        <form id="contact-form" ref={form} noValidate onSubmit={(event) => void submit(event)}>
            <div class="cf-topics" role="group" aria-label={t('contact.topicsLabel')}>
                <span>{t('contact.topicsLabel')}</span>
                {t.list('contact.topics').map(({ label, text }) => (
                    <button
                        type="button"
                        key={label}
                        aria-pressed={draft.topic === label}
                        onClick={() => {
                            sound.play('click');
                            draft.chooseTopic(label, text);
                        }}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div class="cf-grid">
                <Field label={`${t('contact.name')} *`}>
                    <input
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        maxLength={CONTACT_LIMITS.name}
                        ref={company ? firstField : null}
                    />
                </Field>
                <Field label={`${t('contact.email')} *`}>
                    <input name="email" type="email" required autoComplete="email" maxLength={CONTACT_LIMITS.email} />
                </Field>
                <Field label={t('contact.company')}>
                    <input
                        name="company"
                        type="text"
                        autoComplete="organization"
                        maxLength={CONTACT_LIMITS.company}
                        placeholder={t('contact.companyPlaceholder')}
                        defaultValue={company}
                        ref={company ? null : firstField}
                    />
                </Field>
                <Field
                    label={
                        <>
                            {t('contact.phone')} <small>{t('contact.optional')}</small>
                        </>
                    }
                >
                    <input name="phone" type="tel" autoComplete="tel" maxLength={CONTACT_LIMITS.phone} />
                </Field>
            </div>
            <label class="cf-f">
                <span>{t('contact.message')} *</span>
                <textarea
                    name="message"
                    rows={MESSAGE_ROWS}
                    required
                    maxLength={CONTACT_LIMITS.message}
                    ref={draft.textarea}
                    value={draft.message}
                    onInput={(event) => draft.setMessage(event.currentTarget.value)}
                />
            </label>
            <label class="cf-hp" aria-hidden="true">
                {t('contact.honeypot')} <input name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
            </label>
            <label class="cf-ok">
                <input name="consent" type="checkbox" required />
                <span>
                    {t('contact.consent', { name: resume.name })} *{' '}
                    <ExternalLink href={`datenschutz.html?lang=${language}`}>{t('contact.privacy')}</ExternalLink>
                </span>
            </label>
            {problem && (
                <p class="cf-err" role="alert">
                    {t(PROBLEM_TEXT[problem.reason])}
                </p>
            )}
            {status === 'failed' && lastRequest && <SendError request={lastRequest} />}
            <div class="cf-foot">
                <span class="muted small">{t('contact.required')}</span>
                <button class="btn primary" type="submit" disabled={status === 'sending'}>
                    {status === 'sending' ? (
                        t('contact.sending')
                    ) : (
                        <>
                            <Icon name="send" /> {t('contact.send')}
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}
