import { describe, expect, it, vi } from 'vitest';
import { createContactService } from '#application/contact-service.ts';
import { createDialogService } from '#application/dialogs.ts';
import { createProgressService } from '#application/progress-service.ts';
import { isLocked, nextChapter, totalStars } from '#domain/progress/progress.ts';
import { EXPLORABLE_CHAPTERS } from '#shared/contracts/chapters.ts';

describe('Spielstand', () => {
    it('öffnet das Finale erst nach allen Kapiteln und meldet es genau einmal', () => {
        const progress = createProgressService('');
        const completions = EXPLORABLE_CHAPTERS.map((chapter) => progress.visit(chapter).completedAll);
        expect(completions).toEqual([false, false, false, false, false, true]);
        expect(isLocked(progress.get(), 'finale')).toBe(false);
        expect(nextChapter(progress.get())).toBe('finale');
        expect(progress.visit('lake').completedAll).toBe(false);
        progress.visit('finale');
        expect(nextChapter(progress.get())).toBeNull();
    });
    it('verschlechtert Bestwerte nie', () => {
        const progress = createProgressService('');
        progress.recordGame('lab', 12, 2);
        expect(progress.recordGame('lab', 5, 1)).toEqual({ best: 12, stars: 2 });
        expect(totalStars(progress.get())).toBe(2);
    });
    it('kürzt Firmennamen aus der Adresse', () => {
        expect(createProgressService(`  ${'x'.repeat(100)}`).get().company).toHaveLength(40);
    });
});

describe('Dialoge', () => {
    it('schließen in umgekehrter Reihenfolge', () => {
        const dialogs = createDialogService();
        dialogs.open('station', { chapter: 'lab' });
        dialogs.open('contact', {});
        expect(dialogs.top()).toBe('contact');
        dialogs.close('contact');
        expect(dialogs.top()).toBe('station');
    });
    it('öffnen denselben Dialog nur einmal', () => {
        const dialogs = createDialogService();
        dialogs.open('station', { chapter: 'lab' });
        dialogs.open('station', { chapter: 'lake' });
        expect(dialogs.get()).toHaveLength(1);
        expect(dialogs.find('station')?.params.chapter).toBe('lake');
    });
});

describe('Kontakt', () => {
    const request = { name: ' Erika ', email: 'erika@example.com', company: 'Muster & Co', phone: '', message: 'Hallo' };
    const setup = () => {
        const gateway = { send: vi.fn(() => Promise.resolve()), fallbackAddress: () => 'ziel@example.com' };
        const progress = createProgressService('');
        return { gateway, progress, contact: createContactService(gateway, progress, () => ({ email: '', form: 'alias' })) };
    };
    it('sendet bereinigte Angaben und merkt sich die Firma', async () => {
        const { gateway, progress, contact } = setup();
        await contact.send(request, 'Anfrage');
        expect(gateway.send).toHaveBeenCalledWith(expect.objectContaining({ name: 'Erika', subject: 'Anfrage – Muster & Co' }), 'alias');
        expect(progress.get().company).toBe('Muster & Co');
    });
    it('baut einen E-Mail-Link mit sicher kodierten Zeichen', () => {
        expect(setup().contact.mailtoLink(request, 'Anfrage', 'Tel.')).toContain(
            'mailto:ziel@example.com?subject=Anfrage%20%E2%80%93%20Muster%20%26%20Co&body=Hallo'
        );
    });
});
