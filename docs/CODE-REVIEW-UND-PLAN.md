# Code-Review und Umbauplan

Ziel: Die Seite sieht aus und spielt sich wie bisher, der Code darunter ist aber in klare Schichten geteilt,
typgeprüft, ohne verstreute feste Werte und sparsam im Browser der Besucher.

## 1. Ausgangslage

Rund 8 000 Zeilen JavaScript ohne Build-Schritt und ohne Typen. Die Dateien waren thematisch sortiert, die Grenzen
dazwischen hielt aber nichts fest.

| Gemessen (Startseite, kalter Cache) | vorher |
|---|---|
| Anfragen | 87 |
| davon JavaScript-Dateien | 61 |
| davon CSS-Dateien | 20 |
| Übertragen (gzip) | 358 KB |

## 2. Befunde

### Hoch

| Nr. | Befund | Folge |
|---|---|---|
| H1 | Google Fonts kommen direkt von Google-Servern. | Die IP-Adresse jedes Besuchers geht an Google – in Deutschland ein bekanntes Datenschutzproblem – und der erste Seitenaufbau hängt an zwei fremden Servern. |
| H2 | Die Admin-Seite prüft ein Passwort im Browser; Prüfsumme und Klartext standen im öffentlichen Quelltext. | Scheinsicherheit. Die Seite kann nichts verändern, das Passwort schützt also nichts. |
| H3 | Keine Trennung von Daten, Datenaufbereitung und Oberfläche: Die Lebenslauf-Daten sind Skripte, die `window.RESUME` füllen; das Zusammenführen Deutsch/Englisch stand doppelt (Seite und Admin). | Jede Änderung trifft mehrere Stellen, fehlerhafte Daten fallen erst im Browser auf. |
| H4 | 61 einzelne Module und 20 Stylesheets, alle beim Start; auch Spiele, Lebenslauf, Karte und die zweite Sprache. | Unnötige Last beim Besucher. |

### Mittel

| Nr. | Befund |
|---|---|
| M1 | Fachlogik steckt in der Oberfläche: Formularversand, GitHub-Abruf, Statistik, Suche, Sternvergabe. Sie war nur über den Browser testbar. |
| M2 | Oberfläche aus HTML-Zeichenketten mit `innerHTML`; jede Stelle muss selbst an das Maskieren denken (rund 45 Stellen). |
| M3 | Keine Typen: Tippfehler in Schlüsseln, Daten oder Texten fallen erst zur Laufzeit auf. |
| M4 | Große Dateien mit mehreren Aufgaben: Spiele-Engine 439, Renderer 489, Projekt-Viertel 452 Zeilen, `admin.js` als eine einzige Funktion. |
| M5 | Globaler veränderlicher Zustand (`World`, `state`, `progress`) wird überall direkt importiert. |
| M6 | Feste Werte in Formeln, z. B. Bonuspunkte, Zeiten, Farben und Adressen mitten im Code. |
| M7 | Der tägliche GitHub-Abruf schreibt einen Commit pro Tag in die Versionsgeschichte. |

### Gut und deshalb behalten

Bildraten-Steuerung (Leerlauf 15 Bilder/s, hinter Dialogen gar keine), Sprite-Zwischenspeicher, Barrierefreiheit,
Tests in drei Browsern, vollständige Zweisprachigkeit.

## 3. Zielbild

```
database/    Daten: Lebenslauf, Karten, GitHub-Stand (JSON). Kein Code.
backend/     Prüft und bereitet Daten auf, holt GitHub-Zahlen, erzeugt die API (Node, läuft in GitHub Actions).
shared/      Vertrag zwischen Backend und Frontend: Schemas, Typen, API-Pfade.
frontend/    Die Webseite. Bekommt Daten nur über die API.
tests/       Unit-, Architektur- und Browser-Tests.
```

**Ehrlich eingeordnet:** GitHub Pages liefert nur fertige Dateien aus. Es gibt dort keinen laufenden Server und kein
Datenbanksystem. Das Backend läuft deshalb beim Veröffentlichen und einmal täglich in GitHub Actions und legt seine
Antworten als JSON-Dateien unter `/api/v1/` ab. Für die Oberfläche macht das keinen Unterschied: Sie ruft eine
Adresse ab. Ein echter Server könnte später dieselben Adressen bedienen, ohne dass das Frontend sich ändert.

### Schichten (Backend und Frontend gleich)

| Schicht | Aufgabe | darf kennen |
|---|---|---|
| `domain` | Fachregeln, reine Funktionen | nur `shared` |
| `application` | Abläufe und Zustand; beschreibt über Schnittstellen („Ports“), was sie von außen braucht | `domain` |
| `infrastructure` | Umsetzung der Ports: Netz, Speicher, Ton, PDF | `application`, `domain` |
| `presentation` | Oberfläche, Spielwelt, Minispiele (nur Frontend) | `application`, `domain` |
| `app` / `cli` | Startpunkt, setzt alles zusammen | alles |

Ein Architektur-Test prüft diese Regeln bei jeder Änderung.

### Werkzeuge und Begründung

| Wahl | Warum |
|---|---|
| TypeScript (streng) | Daten, Texte und Schnittstellen werden vor dem Veröffentlichen geprüft. |
| Preact | Komponenten statt HTML-Zeichenketten; nur rund 5 KB. React brächte für diese Seite das Zehnfache mit. |
| Vite | Bündelt, verkleinert und teilt den Code; Teile laden erst bei Bedarf. |
| Zod (nur Backend) | Ein Schema prüft die Daten und liefert zugleich die Typen. Landet nicht im Browser. |
| Vitest, Playwright | Schnelle Tests der Regeln, echte Tests im Browser. |
| Canvas ohne Spiele-Framework | Die Zeichenroutinen sind schon sparsam; eine Bibliothek würde nur Gewicht hinzufügen. |

## 4. Schritte

1. **Gerüst:** Ordner, TypeScript, Vite, ESLint, Vitest, Importkürzel.
2. **Database:** Lebenslauf und Karten als JSON; Schema in `shared/`.
3. **Backend:** Daten prüfen, Sprachen zusammenführen, API erzeugen, GitHub-Abruf in Schichten.
4. **Frontend-Kern:** Fachregeln, Zustände, Ports und Adapter – mit Unit-Tests.
5. **Oberfläche:** Preact-Komponenten je Bereich, gleiche Klassen und gleiches Aussehen.
6. **Welt und Spiele:** typisieren, große Dateien aufteilen, feste Werte benennen.
7. **Browser schonen:** Code-Splitting, eigene Schriftdateien, nur die gewählte Sprache laden.
8. **Absichern:** Tests, Bildvergleich alt/neu, Messung alt/neu, CI, Veröffentlichung, Anleitung.

Ergebnis und Messwerte: [ARCHITEKTUR.md](ARCHITEKTUR.md).
