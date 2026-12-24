# Architektur

## Überblick

```
 database/ ──lesen──▶ backend/ ──schreiben──▶ /api/v1/*.json ──fetch──▶ frontend/
                         ▲                          ▲                      │
                      GitHub                        └───── shared/ ────────┘
                                                   (Schemas, Typen, Adressen)
```

GitHub Pages liefert nur fertige Dateien aus; dort läuft kein Server und keine Datenbank. Das Backend arbeitet deshalb beim
Veröffentlichen und einmal täglich in GitHub Actions und legt seine Antworten als Dateien ab. Das Frontend merkt davon nichts:
Es ruft Adressen ab, die ein echter Server unverändert bedienen könnte. Auch die Datenbank steckt hinter einer Schnittstelle
(`DocumentStore`) und ließe sich austauschen, ohne die Abläufe anzufassen.

## Schichten

| Schicht | Aufgabe | darf benutzen |
|---|---|---|
| `domain` | Fachregeln als reine Funktionen: Fortschritt, Zeiträume, Übersetzung zusammenführen | `shared` |
| `application` | Abläufe und Zustand; nennt in `ports.ts`, was sie von außen braucht | `domain`, `shared` |
| `infrastructure` | setzt die Ports um: Netz, Speicher, Ton, PDF, GitHub, Dateien | `application`, `domain`, `shared` |
| `presentation` | Oberfläche, Spielwelt, Minispiele (nur Frontend) | `application`, `domain`, `shared` |
| `app/`, `cli/` | Startpunkte; verbinden alles | alles |

`tests/unit/architecture.test.ts` prüft diese Tabelle bei jeder Änderung. Ein verbotener Import lässt den Test scheitern.

## Wo finde ich was?

| Ich möchte … | Datei |
|---|---|
| einen Eintrag im Lebenslauf ändern | `database/resume/de.json`, `en.json` |
| ein Feld ergänzen | `shared/contracts/resume.ts`, dann die Daten; TypeScript zeigt den Rest |
| einen Knopftext ändern | `frontend/src/application/i18n/locales/` |
| ein Gebäude versetzen | `frontend/src/presentation/world/config/layout.ts` |
| Farben ändern | `styles/tokens.css` (Oberfläche), `world/config/palette.ts` (Spielwelt) |
| ein Minispiel anpassen | `presentation/games/<name>/`, Schwierigkeit in den Konstanten oben |
| ein neues Minispiel bauen | Ordner in `presentation/games/`, dann in `games/catalog.ts` eintragen |
| Sparsamkeit der Welt einstellen | `presentation/world/config/performance.ts` |

## Ein Klick durch die Schichten

Der Besucher beantwortet eine Rätselfrage:

1. `presentation/features/station/quiz.tsx` meldet die Wahl an den `ProgressService`.
2. `application/progress-service.ts` legt den neuen Zustand an, die Regeln dazu stehen in `domain/progress/progress.ts`.
3. Alle Ansichten, die den Fortschritt abonniert haben, zeichnen sich neu.

## Ein Minispiel

Die Engine (`presentation/games/engine/`) übernimmt Zeit, Countdown, Punkte, Combo, Sterne, Eingabe und Effekte. Ein Spiel
liefert nur `update`, `draw` und die Reaktion auf Eingaben (`MiniGame`). Jedes Spiel lädt erst, wenn jemand es startet.

## Schonend für den Browser

- **Wenig laden:** Spiele, Dialoge, Karten, PDF-Erzeugung und die zweite Sprache kommen erst bei Bedarf. Zod prüft im Backend
  und landet nicht auf der Seite (Ausnahme: `/admin.html`).
- **Wenig zeichnen:** 60 Bilder je Sekunde nur bei Bewegung, 15 im Stand, keine hinter Dialogen oder im Hintergrund-Tab.
  Unbewegliches liegt vorgezeichnet bereit.
- **Keine fremden Server beim Start:** Schriften liefert die Seite selbst aus.
- **Rücksicht:** „Weniger Bewegung“ im Betriebssystem schaltet Animationen ab.

Gemessen mit `npm run measure`, ohne Grafikkarte (ungünstiger Fall), Bildschirm 1600 × 900 bei doppelter Auflösung. Alt und neu
auf demselben Rechner direkt nacheinander:

| | vorher | nachher |
|---|---|---|
| Anfragen beim Start | 87 | 20 |
| Übertragen (gzip) | 358 KB | 244 KB |
| Hauptthread: Startbildschirm | 23 % | 21 % |
| Hauptthread: Welt, Figur steht | 27 % | 20 % |
| Hauptthread: Welt, Figur läuft | 39 % | 41 % |
| Hauptthread: Dialog offen | 8 % | 2 % |
| Hauptthread: Weltkarte | 15 % | 1 % |
| Hauptthread: Minispiel | 36 % | 33 % |

Der Unterschied beim Laufen liegt im Bereich der Messschwankung. Dort zeichnet der Browser selbst, der eigene Code macht rund ein
Viertel davon aus.

## Tests

| Art | Ordner | prüft |
|---|---|---|
| Unit | `tests/unit/` | Fachregeln, Abläufe mit nachgestelltem GitHub, Wegfindung, Wörterbücher |
| Architektur | `tests/unit/architecture.test.ts` | Schichtgrenzen |
| Browser | `tests/e2e/` | alle Kapitel und Spiele, Finale, Kontakt, PDF, Sprachen, Kontrast nach WCAG AA; Desktop und Handy |
| Leistung | `tests/performance/` | Ladegewicht und Rechenlast mit Höchstwerten |
