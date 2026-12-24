import { useApp, useI18n } from '../../app-context.ts';
import type { DialogParams } from '#application/dialogs.ts';
import { CloseButton, Dialog, DialogHead } from '../../components/dialog.tsx';
import { ContactForm } from './contact-form.tsx';

const TITLE_ID = 'contact-title';
const CONFIRMATION_MS = 5200;

export function ContactDialog({ question }: DialogParams['contact']) {
    const {
        flow,
        services: { notifications, sound }
    } = useApp();
    const { t } = useI18n();
    const close = () => flow.close('contact');
    const confirm = () => {
        close();
        notifications.show({ icon: 'check', kicker: t('contact.sent'), title: t('contact.thanks'), durationMs: CONFIRMATION_MS });
        sound.play('fanfare');
    };
    return (
        <Dialog id="contact" labelledBy={TITLE_ID} onBackdropClick={close}>
            <div class="panel narrow contact-panel">
                <CloseButton onClick={close} />
                <DialogHead kicker={t('contact.kicker')} title={t('contact.title')} titleId={TITLE_ID}>
                    {t('contact.intro')}
                </DialogHead>
                <ContactForm question={question} onSent={confirm} />
            </div>
        </Dialog>
    );
}
