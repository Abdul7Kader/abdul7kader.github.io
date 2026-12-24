// Regeln für eine Kontaktanfrage.

export interface ContactRequest {
    name: string;
    email: string;
    company: string;
    phone: string;
    message: string;
}

export const CONTACT_LIMITS: Record<keyof ContactRequest, number> = { name: 80, email: 120, company: 80, phone: 40, message: 3000 };

export interface ContactProblem {
    field: 'name' | 'email' | 'message' | 'consent';
    reason: 'required' | 'email' | 'consent';
}

const EMAIL = /^[^\s@]+@[^\s@]+$/;

export const trimRequest = ({ name, email, company, phone, message }: ContactRequest): ContactRequest => ({
    name: name.trim(),
    email: email.trim(),
    company: company.trim(),
    phone: phone.trim(),
    message: message.trim()
});

/** Erstes Problem oder null, wenn die Anfrage gesendet werden kann */
export function findContactProblem(request: ContactRequest, consent: boolean): ContactProblem | null {
    const { name, email, message } = trimRequest(request);
    if (!name) return { field: 'name', reason: 'required' };
    if (!EMAIL.test(email)) return { field: 'email', reason: 'email' };
    if (!message) return { field: 'message', reason: 'required' };
    return consent ? null : { field: 'consent', reason: 'consent' };
}
