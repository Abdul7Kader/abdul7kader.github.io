# Warum die Seite so aufgebaut ist

Ziel: Personalverantwortliche sollen Abdul **kennenlernen wollen** – nicht nur eine hübsche Seite sehen.
Jede Entscheidung hat einen Grund aus der Forschung. Wo die Belege schwach sind, steht das dabei.

| Erkenntnis | Belege | So eingebaut |
|---|---|---|
| **Der erste Blick dauert Sekunden.** Augen suchen Name, aktuelle Stelle, Zeiträume, Ausbildung. | Eye-Tracking von Ladders: im Schnitt 7,4 s. Firmenstudie, kleine Stichprobe. | Stelle und Studium auf der Startseite; Zeile „Auf einen Blick“ im Lebenslauf und im PDF. |
| **Wissenslücken machen neugierig.** Wer erst rät, will die Antwort wissen und merkt sie sich besser. | Loewenstein (Informationslücke); Kang u. a. 2009. | „Raten Sie mal“: eine Frage je Kapitel, danach die Auflösung. „Im nächsten Kapitel“ macht eine neue Lücke auf. |
| **Höhepunkt und Schluss prägen die Erinnerung.** | Metaanalyse 2022, starker Zusammenhang (r ≈ 0,58). | Endspurt mit doppelten Punkten; Feuerwerk nach dem letzten Kapitel; persönliches Finale mit Firmenname. |
| **Angefangenes will man zu Ende bringen.** | Metaanalyse 2025: Der Drang weiterzumachen ist belegt, das bessere Erinnern (Zeigarnik) nicht. | Sternbalken, „noch n Punkte bis zum nächsten Stern“, Fähnchen an entdeckten Häusern. |
| **Wir beurteilen Menschen nach Wärme und Können.** Bei Bewerbungen zählt Können mehr. | Forschung von Fiske, Cuddy u. a. | „Was Ihr Team davon hat“ steht in jedem Kapitel ganz oben (Können); die Herzen im SUP-Slalom sind echte Ehrenämter (Wärme). |
| **Fragen stellen schafft Nähe, kleine Schritte senken die Hürde.** | Huang u. a. 2017 zu Rückfragen im Gespräch. Die Übertragung auf ein Formular ist unsere Annahme. | Gesprächsfragen im Finale: antippen, und die Nachricht ist begonnen. Themen im Kontaktformular. |

## Grenzen, die wir einhalten

- **Alles Wichtige geht ohne Spiel.** Studien zu spielerischen Bewerbungsseiten widersprechen sich. Deshalb ist jedes
  Spiel überspringbar, und der Lebenslauf in 30 Sekunden ist immer einen Klick entfernt.
- **Keine Tricks.** Keine erfundenen Empfehlungen, kein Zeitdruck außerhalb der Spiele, keine künstliche Knappheit.
- **Nur Fakten aus den Lebenslauf-Daten.** Fragen und Auflösungen stehen in `data/resume.de.js` und `data/resume.en.js`
  bei jeder Station: `ask` (Frage, Antworten, Nummer der richtigen ab 0, Auflösung), `value` (Nutzen), `teaser` (Ausblick).
  `{countries}` wird durch die berechnete Zahl der Länder ersetzt. Die Gesprächsfragen stehen unter `finale.questions`.
- **Pflege:** Ändert sich ein Fakt (zum Beispiel ein weiteres Projekt mit Kunden), auch die passende Frage prüfen.

## Quellen

- Ladders, Eye-Tracking-Studie: <https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-74-seconds/541582/>
- Golman & Loewenstein, Information Gaps: <https://www.cmu.edu/dietrich/sds/docs/golman/Information%20Gaps--Golman%20and%20Loewenstein.pdf>
- Kang u. a. 2009, Neugier und Gedächtnis: <https://pubmed.ncbi.nlm.nih.gov/19619181/>
- Metaanalyse zur Peak-End-Regel 2022: <https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html>
- Metaanalyse zu Zeigarnik und Ovsiankina 2025: <https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html>
- Wärme und Kompetenz: <https://pmc.ncbi.nlm.nih.gov/articles/PMC3792573>
- Huang u. a. 2017, Fragen stellen: <https://www.hks.harvard.edu/centers/cpl/publications/it-doesnt-hurt-ask-question-asking-increases-liking>
- Spielerische Personalauswahl, dafür: <https://d.lib.msu.edu/etd/16457?q=W+P> · dagegen: <https://prism.ucalgary.ca/bitstream/11023/1916/4/ucalgary_2014_chow_sam.pdf>
