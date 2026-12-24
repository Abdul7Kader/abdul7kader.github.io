// Erzeugt das PDF direkt im Browser – farbig und unabhängig von den Druckeinstellungen.
// html2canvas „fotografiert“ eine A4-breite Kopie des Lebenslaufs, jsPDF verteilt das Bild auf Seiten und legt eine
// unsichtbare Textebene sowie die Links darüber. Beide Bibliotheken werden erst beim Klick geladen.
import type { jsPDF } from 'jspdf';
import type { PdfDocumentInfo, PdfExporter } from '#application/ports.ts';
import { findBreakPoints, splitIntoPages } from './page-breaks.ts';
import { readTextLines, toPdfCharacters, type TextLine } from './text-layer.ts';

const MARGIN_PT = 30;
const IMAGE_SCALE = 2; // scharf auf hochauflösenden Bildschirmen, Datei bleibt klein
const JPEG_QUALITY = 0.92;
const PAPER_COLOR = '#ffffff';
const MIN_FONT_PT = 4;
const BASELINE = 0.78; // Grundlinie innerhalb der Zeilenhöhe

interface PageArea {
    from: number;
    to: number;
    pointsPerPixel: number;
}

/** Kopie in Druckbreite; steht außerhalb des Bildschirms und bekommt dort ihr endgültiges Layout */
async function mountPrintCopy(element: HTMLElement): Promise<{ page: HTMLElement; remove: () => void }> {
    const host = document.createElement('div');
    host.className = 'pdf-host';
    const page = element.cloneNode(true) as HTMLElement;
    page.classList.add('pdf-mode');
    host.append(page);
    document.body.append(host);
    await Promise.all([document.fonts.ready, ...[...page.querySelectorAll('img')].map((image) => image.decode().catch(() => undefined))]);
    return { page, remove: () => host.remove() };
}

function cropToJpeg(image: HTMLCanvasElement, { from, to }: PageArea, pixelRatio: number): string {
    const part = document.createElement('canvas');
    part.width = image.width;
    part.height = Math.ceil((to - from) * pixelRatio);
    const context = part.getContext('2d');
    if (!context) throw new Error('Canvas 2D wird nicht unterstützt');
    context.fillStyle = PAPER_COLOR;
    context.fillRect(0, 0, part.width, part.height);
    context.drawImage(image, 0, Math.floor(from * pixelRatio), image.width, part.height, 0, 0, image.width, part.height);
    return part.toDataURL('image/jpeg', JPEG_QUALITY);
}

function addTextLayer(pdf: jsPDF, lines: readonly TextLine[], area: PageArea): void {
    const { from, to, pointsPerPixel } = area;
    pdf.setFont('helvetica', 'normal');
    for (const line of lines) {
        const middle = line.top + line.height / 2;
        const text = toPdfCharacters(line.text);
        if (middle < from || middle >= to || !text.trim()) continue;
        pdf.setFontSize(Math.max(MIN_FONT_PT, line.fontSize * pointsPerPixel));
        const naturalWidth = pdf.getTextWidth(text);
        const horizontalScale = naturalWidth ? ((line.right - line.left) * pointsPerPixel) / naturalWidth : 1;
        pdf.text(text, MARGIN_PT + line.left * pointsPerPixel, MARGIN_PT + (line.top - from + line.height * BASELINE) * pointsPerPixel, {
            renderingMode: 'invisible',
            horizontalScale
        });
    }
}

function addLinks(pdf: jsPDF, page: HTMLElement, area: PageArea): void {
    const { from, to, pointsPerPixel } = area;
    const origin = page.getBoundingClientRect();
    for (const link of page.querySelectorAll<HTMLAnchorElement>('a[href^="http"], a[href^="mailto:"]')) {
        const box = link.getBoundingClientRect();
        const top = box.top - origin.top;
        if (top < from || top >= to || !box.width) continue;
        pdf.link(
            MARGIN_PT + (box.left - origin.left) * pointsPerPixel,
            MARGIN_PT + (top - from) * pointsPerPixel,
            box.width * pointsPerPixel,
            box.height * pointsPerPixel,
            { url: link.href }
        );
    }
}

async function render(page: HTMLElement, info: PdfDocumentInfo): Promise<void> {
    const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
    const width = page.scrollWidth;
    const height = page.scrollHeight;
    const lines = readTextLines(page);
    const breakPoints = findBreakPoints(page);
    const image = await html2canvas(page, {
        scale: IMAGE_SCALE,
        useCORS: true,
        backgroundColor: PAPER_COLOR,
        logging: false,
        windowWidth: width
    });

    const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
    const contentWidth = pdf.internal.pageSize.getWidth() - MARGIN_PT * 2;
    const contentHeight = pdf.internal.pageSize.getHeight() - MARGIN_PT * 2;
    const pointsPerPixel = contentWidth / width;
    splitIntoPages(height, contentHeight / pointsPerPixel, breakPoints).forEach(([from, to], index) => {
        const area = { from, to, pointsPerPixel };
        if (index) pdf.addPage();
        pdf.addImage(
            cropToJpeg(image, area, image.width / width),
            'JPEG',
            MARGIN_PT,
            MARGIN_PT,
            contentWidth,
            (to - from) * pointsPerPixel,
            undefined,
            'FAST'
        );
        addTextLayer(pdf, lines, area);
        addLinks(pdf, page, area);
    });
    pdf.setProperties({ title: info.title, author: info.author, subject: info.subject, creator: location.host });
    pdf.save(info.fileName);
}

export function createPdfExporter(): PdfExporter {
    return {
        async export(element, info) {
            const { page, remove } = await mountPrintCopy(element);
            try {
                await render(page, info);
            } finally {
                remove();
            }
        }
    };
}
