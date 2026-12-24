# Daten

Nur Daten, kein Code. Der Aufbau ist in `shared/contracts/` festgelegt; `npm run api:check` prüft ihn.

| Datei | Inhalt | gepflegt von |
|---|---|---|
| `resume/de.json` | Lebenslauf, vollständig | Hand oder `/admin.html` |
| `resume/en.json` | nur, was vom Deutschen abweicht. Objekte werden feldweise ergänzt, Listen ganz ersetzt. | Hand oder `/admin.html` |
| `activity/github.json` | letzter eingecheckter Stand der GitHub-Zahlen; vor dem Veröffentlichen kommt ein frischer dazu | `npm run activity:sync` |
| `maps/*.json` | Länderumrisse (Natural Earth, gemeinfrei) | `tools/build-maps` |
