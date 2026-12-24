import { describe, expect, it } from 'vitest';
import { findContactProblem, type ContactRequest } from '#domain/contact.ts';

const request = (change: Partial<ContactRequest> = {}): ContactRequest => ({
    name: 'Erika',
    email: 'erika@example.com',
    company: '',
    phone: '',
    message: 'Hallo',
    ...change
});

describe('Kontaktanfrage', () => {
    it.each([
        [request(), true, null],
        [request({ name: '  ' }), true, 'name'],
        [request({ email: 'erika@' }), true, 'email'],
        [request({ message: '\n' }), true, 'message'],
        [request(), false, 'consent']
    ])('meldet das erste Problem (%#)', (candidate, consent, field) => {
        expect(findContactProblem(candidate, consent)?.field ?? null).toBe(field);
    });
});
