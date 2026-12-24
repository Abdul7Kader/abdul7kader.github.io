import { describe, expect, it } from 'vitest';
import { mergeTranslation } from '#backend/domain/merge-translation.ts';
import { translationDifference } from '#domain/resume/translation-difference.ts';
import { loadResume } from '../../support/resume.ts';

describe('translationDifference', () => {
    const [base, translation] = [loadResume('de'), loadResume('en')];

    it('ergibt mit der Grundsprache wieder die ganze Übersetzung', () => {
        expect(mergeTranslation(base, translationDifference(base, translation))).toEqual(translation);
    });
    it('ist leer, wenn nichts übersetzt ist', () => {
        expect(translationDifference(base, structuredClone(base))).toEqual({});
    });
});
