import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { CHAPTER_COUNT } from '#domain/progress/progress.ts';
import type { DialogParams } from '#application/dialogs.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { Dialog } from '../../components/dialog.tsx';
import { Icon } from '../../components/icon.tsx';
import { CvPage } from './cv-page.tsx';

/** Kompakter Lebenslauf mit Werkzeugleiste; das PDF entsteht aus derselben Seite. */
export function CvDialog({ returnTo, savePdf }: DialogParams['cv']) {
    const {
        flow,
        services: { pdf, sound }
    } = useApp();
    const { t } = useI18n();
    const { resume } = useResume();
    const { started } = useProgress();
    const [exporting, setExporting] = useState(false);
    const page = useRef<HTMLElement>(null);

    const exportPdf = useCallback(async () => {
        if (!page.current) return;
        sound.play('click');
        setExporting(true);
        try {
            await pdf.export(page.current, {
                title: t('cv.pdfTitle', { name: resume.name }),
                author: resume.name,
                subject: t('cv.pdfSubject'),
                fileName: t('cv.pdfFile')
            });
        } catch {
            window.print(); // Ausweg: Der Druckdialog kann ebenfalls als PDF speichern.
        } finally {
            setExporting(false);
        }
    }, [t]);
    useEffect(() => {
        if (savePdf) void exportPdf();
    }, []);

    const explore = () => {
        flow.close('cv');
        flow.start();
    };

    return (
        <Dialog id="cv" label={t('cv.aria')}>
            <div class="cv-sheet">
                <div class="cv-toolbar">
                    <button type="button" class="btn ghost small" onClick={() => flow.close('cv')}>
                        ← {returnTo === 'start' && !started ? t('cv.back') : t('cv.backToWorld')}
                    </button>
                    <div class="tb-r">
                        <button type="button" class="btn ghost small" onClick={() => flow.open('contact', {})}>
                            <Icon name="send" /> {t('cv.contact')}
                        </button>
                        <button type="button" class="btn dark small" disabled={exporting} onClick={() => void exportPdf()}>
                            <Icon name="download" /> {exporting ? t('cv.pdfBusy') : t('cv.savePdf')}
                        </button>
                    </div>
                </div>
                <CvPage pageRef={page} />
                <footer class="cv-foot">
                    <div>
                        <strong>{t('cv.playTitle')}</strong>
                        {t('cv.playText', { n: CHAPTER_COUNT })}
                    </div>
                    <button type="button" class="btn primary" onClick={explore}>
                        ▶ {t('cv.play')}
                    </button>
                </footer>
            </div>
        </Dialog>
    );
}
