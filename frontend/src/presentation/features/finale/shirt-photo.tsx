import { useEffect, useRef, useState } from 'preact/hooks';
import { useI18n } from '../../app-context.ts';
import { loadStickerFonts, paintShirt } from './shirt-painter.ts';

async function loadPhoto(src: string): Promise<HTMLImageElement> {
    const photo = new Image();
    photo.src = src;
    await photo.decode();
    return photo;
}

/** Foto von Abdul; der Firmenname erscheint beim Tippen auf seinem T-Shirt. */
export function ShirtPhoto({ src, label, company }: { src: string; label: string; company: string }) {
    const { t } = useI18n();
    const canvas = useRef<HTMLCanvasElement>(null);
    const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
    const [fontsReady, setFontsReady] = useState(false);
    useEffect(() => {
        void loadPhoto(src).then(setPhoto, () => undefined); // ohne Foto bleibt die Fläche leer
        void loadStickerFonts().then(
            () => setFontsReady(true),
            () => undefined
        );
    }, [src]);
    const band = t('finale.stickerBand');
    useEffect(() => {
        if (!photo) return undefined;
        const request = requestAnimationFrame(() => {
            if (canvas.current) paintShirt(canvas.current, photo, { company, band });
        });
        return () => cancelAnimationFrame(request);
    }, [photo, fontsReady, company, band]);
    return (
        <div class="tshirt">
            <canvas class="tshirt-cnv" role="img" aria-label={label} ref={canvas} />
            <span class="trophy">🏆</span>
        </div>
    );
}
