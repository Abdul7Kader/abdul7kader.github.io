// Vorschaubild für geteilte Links (LinkedIn, WhatsApp, E-Mail): assets/img/vorschau.jpg, 1200 × 630.
//   node tools/build-preview.mjs
// Das Foto wird unverändert eingesetzt. Danach prüfen, dass die Schriften geladen waren (Netz nötig).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(import.meta.dirname, '..');
const photo = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'assets/img/profilbild.jpg')).toString('base64');
const SIZE = { width: 1200, height: 630 };

const html = `<!DOCTYPE html><html lang="de"><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Outfit:wght@500;700&display=block" rel="stylesheet">
<style>
    * { margin: 0; box-sizing: border-box; }
    body { width: 1200px; height: 630px; display: grid; grid-template-columns: 1fr 462px; color: #fff; background: radial-gradient(900px 620px at 88% 30%, #3a2f86, transparent 65%), #0d1530; font-family: Outfit, sans-serif; overflow: hidden; }
    .copy { padding: 0 20px 0 70px; align-self: center; }
    p { font-size: 29px; font-weight: 500; line-height: 1.35; color: #dbe2ff; }
    h1 { font: 800 66px/1.06 'Bricolage Grotesque', sans-serif; letter-spacing: -0.035em; margin: 0 0 26px; }
    h1 span { background: linear-gradient(100deg, #ffb27a, #ff6b8b 60%, #a98bff); -webkit-background-clip: text; background-clip: text; color: transparent; }
    b { display: block; margin-top: 34px; font-size: 31px; font-weight: 700; color: #fff; }
    img { align-self: center; width: 396px; height: 500px; object-fit: cover; object-position: 50% 25%; border-radius: 34px; box-shadow: 0 0 0 3px #ff8f7a, 0 40px 80px rgba(0, 0, 0, 0.5); }
</style>
<div class="copy">
    <h1>2014 neu angefangen.<br><span>Heute<br>Softwareentwickler.</span></h1>
    <p>Was dazwischen passiert ist?<br>Raten Sie mit.</p>
    <b>Abdul Kader Sabouni</b>
</div>
<img src="${photo}" alt="">`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SIZE });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const ok = await page.evaluate(() => document.fonts.check('800 66px "Bricolage Grotesque"') && [...document.fonts].some(f => f.status === 'loaded'));
await page.screenshot({ path: path.join(ROOT, 'assets/img/vorschau.jpg'), type: 'jpeg', quality: 86 });
await browser.close();
console.log(ok ? 'assets/img/vorschau.jpg erzeugt' : 'Achtung: Schriften nicht geladen – Bild bitte mit Netz neu erzeugen');
