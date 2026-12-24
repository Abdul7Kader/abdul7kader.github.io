// Vorschaubild für geteilte Links (LinkedIn, WhatsApp, E-Mail): frontend/public/assets/img/vorschau.jpg
//   npm run preview-image
// Das Foto wird unverändert eingesetzt.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium } from '@playwright/test';

const SIZE = { width: 1200, height: 630 };
const JPEG_QUALITY = 86;
const IMAGES = path.resolve(import.meta.dirname, '../frontend/public/assets/img');
const require = createRequire(import.meta.url);

const asDataUrl = (file: string, type: string): string => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const fontFace = (family: string, file: string): string =>
    `@font-face { font-family: '${family}'; font-weight: 200 800; src: url(${asDataUrl(require.resolve(file), 'font/woff2')}); }`;

const html = `<!DOCTYPE html><html lang="de"><meta charset="utf-8">
<style>
    ${fontFace('Bricolage Grotesque', '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2')}
    ${fontFace('Outfit', '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2')}
    * { margin: 0; box-sizing: border-box; }
    body {
        width: ${SIZE.width}px; height: ${SIZE.height}px; display: grid; grid-template-columns: 1fr 462px; overflow: hidden;
        color: #fff; background: radial-gradient(900px 620px at 88% 30%, #3a2f86, transparent 65%), #0d1530; font-family: Outfit;
    }
    .copy { padding: 0 20px 0 70px; align-self: center; }
    p { font-size: 29px; font-weight: 500; line-height: 1.35; color: #dbe2ff; }
    h1 { font: 800 66px/1.06 'Bricolage Grotesque'; letter-spacing: -0.035em; margin-bottom: 26px; }
    h1 span { background: linear-gradient(100deg, #ffb27a, #ff6b8b 60%, #a98bff); background-clip: text; color: transparent; }
    b { display: block; margin-top: 34px; font-size: 31px; font-weight: 700; }
    img {
        align-self: center; width: 396px; height: 500px; object-fit: cover; object-position: 50% 25%; border-radius: 34px;
        box-shadow: 0 0 0 3px #ff8f7a, 0 40px 80px rgba(0, 0, 0, 0.5);
    }
</style>
<div class="copy">
    <h1>2014 neu angefangen.<br><span>Heute<br>Softwareentwickler.</span></h1>
    <p>Was dazwischen passiert ist?<br>Raten Sie mit.</p>
    <b>Abdul Kader Sabouni</b>
</div>
<img src="${asDataUrl(path.join(IMAGES, 'profilbild.jpg'), 'image/jpeg')}" alt="">`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SIZE });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const output = path.resolve(process.argv[2] ?? path.join(IMAGES, 'vorschau.jpg'));
await page.screenshot({ path: output, type: 'jpeg', quality: JPEG_QUALITY });
await browser.close();
console.log(`${output} erzeugt`);
