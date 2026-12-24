import type { ContactRequest } from '#domain/contact.ts';
import { trimRequest } from '#domain/contact.ts';
import type { ContactGateway } from './ports.ts';
import type { ProgressService } from './progress-service.ts';

export interface ContactService {
    send: (request: ContactRequest, subject: string) => Promise<void>;
    /** Öffnet das E-Mail-Programm mit derselben Nachricht – falls das Senden nicht klappt. */
    mailtoLink: (request: ContactRequest, subject: string, phoneLabel: string) => string | null;
}

interface ContactAddresses {
    email: string;
    form: string;
}

const withCompany = (subject: string, company: string): string => (company ? `${subject} – ${company}` : subject);

export function createContactService(
    gateway: ContactGateway,
    progress: ProgressService,
    addresses: () => ContactAddresses
): ContactService {
    return {
        async send(request, subject) {
            const message = trimRequest(request);
            await gateway.send({ ...message, subject: withCompany(subject, message.company) }, addresses().form.trim());
            if (message.company && !progress.get().company) progress.setCompany(message.company);
        },
        mailtoLink(request, subject, phoneLabel) {
            const address = addresses().email || gateway.fallbackAddress();
            if (!address) return null;
            const { name, company, phone, message } = trimRequest(request);
            const signature = [name, company].filter(Boolean).join(', ');
            const body = `${message}\n\n${signature}${phone ? `\n${phoneLabel} ${phone}` : ''}`;
            return `mailto:${address}?subject=${encodeURIComponent(withCompany(subject, company))}&body=${encodeURIComponent(body)}`;
        }
    };
}
