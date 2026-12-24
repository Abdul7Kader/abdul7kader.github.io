# Interaktiver Lebenslauf – Abdul Kader Sabouni

Ein Lebenslauf als kleine, begehbare Spielwelt: sechs Kapitel mit Rätselfrage und Minispiel, ein Projekt-Viertel von oben
und ein Finale. Wer es eilig hat, bekommt alles auf einer Seite, auch als PDF. Deutsch und Englisch, hell und dunkel.

**Technik:** TypeScript, Preact, Canvas ohne Spiele-Engine, Vite, Zod, Vitest, Playwright. Läuft auf GitHub Pages.

## Aufbau

```
database/    Daten als JSON: Lebenslauf, Karten, GitHub-Zahlen
backend/     prüft die Daten, holt GitHub-Zahlen, erzeugt die API
shared/      Vertrag zwischen Backend und Frontend: Schemas, Typen, Adressen
frontend/    die Webseite; bekommt Daten nur über die API
tests/       Unit-, Architektur- und Browser-Tests, Messung
tools/       Textliste, Vorschaubild, Kartendaten
docs/        Architektur, Konzept, Textliste
```

Backend und Frontend sind in dieselben Schichten geteilt (`domain`, `application`, `infrastructure`, dazu `presentation` im
Frontend). Wer was kennen darf und warum: [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md).

## Starten

Voraussetzung: Node.js 22.18 oder neuer.

```bash
npm install
npm run dev          # http://localhost:5173
```

Nützliche Adressen: `?lang=en`, `?theme=dark`, `?firma=Musterfirma`, `#lebenslauf`, `#kontakt`, `/admin.html`, `/links/`.

| Befehl | Zweck |
|---|---|
| `npm run build` | fertige Seite nach `dist/` |
| `npm run preview` | die fertige Seite ansehen (http://localhost:4173) |
| `npm run check` | Typen, Regeln, Formatierung, Unit- und Architekturtests, Daten |
| `npm run test:e2e` | Browser-Tests gegen `dist/` (einmalig: `npx playwright install chromium`) |
| `npm run measure` | Ladegewicht und Rechenlast messen |
| `npm run frame-rate` | Bilder pro Sekunde in jedem Minispiel |
| `npm run screenshots` | Bilder aller Ansichten nach `shots/` |
| `npm run texts` | `docs/texte.md` neu schreiben und Doppelungen melden |
| `npm run preview-image` | Vorschaubild für geteilte Links erzeugen |
| `npm run format` | alles einheitlich formatieren |

## Inhalte pflegen

| Was | Wo |
|---|---|
| Lebenslauf, deutsch (Grundlage) | `database/resume/de.json` |
| Lebenslauf, englisch (nur, was abweicht) | `database/resume/en.json` |
| Texte der Oberfläche | `frontend/src/application/i18n/locales/` |

Bequemer geht es über `/admin.html`: Felder ändern, das erzeugte JSON in die angezeigte Datei kopieren, einchecken. Die Seite
speichert selbst nichts und braucht deshalb kein Passwort. Sie prüft die Eingaben mit demselben Schema wie das Backend und
erzeugt auch persönliche Bewerbungslinks (`?firma=…`).

Fehlt ein Pflichtfeld oder passen die Sprachen nicht zusammen, bricht `npm run build` ab und nennt die Stelle.

## Veröffentlichen

`.github/workflows/check.yml` prüft jede Änderung in Chromium, Firefox und WebKit. `deploy.yml` veröffentlicht nach jeder
Änderung auf `main` und einmal täglich mit frischen GitHub-Zahlen.

**Einmalig einstellen:** *Settings → Pages → Build and deployment → Source:* „GitHub Actions“.

## GitHub-Zahlen mit privaten Projekten

Ohne weitere Einstellung zählen nur öffentliche Beiträge. Damit auch private mitzählen (nur als Zahl, nie mit Namen oder
Commit-Texten):

1. **Profil:** *Settings → Public profile → Contributions & activity →* „Include private contributions on my profile“.
2. **Token:** *Settings → Developer settings → Fine-grained tokens → Generate new token*. Zugriff auf „All repositories“,
   Rechte „Contents: Read-only“ und „Metadata: Read-only“, keine Schreibrechte.
3. **Secret:** in diesem Repository *Settings → Secrets and variables → Actions → New repository secret*, Name `ACTIVITY_TOKEN`.
4. **Testen:** *Actions → Veröffentlichen → Run workflow*. Im Schritt „GitHub-Zahlen holen“ steht danach „davon privat …“.
