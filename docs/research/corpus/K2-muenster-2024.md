# K2 — Münster: Bevölkerung und Haushalte

Vorbereitung geprüft am **04.10.2026**, Quellenabruf **02.10.2026**. Status: Kandidat für den empirischen Piloten; keine unabhängigen Referenzen, keine erhobenen Studienergebnisse.

## Quelle und Weiterverwendung

**Stadt Münster**, Bevölkerungsdaten auf Ebene der Kommunalwahlbezirke 2025, Stichtag **31.12.2024**. [Datensatz](https://opendata.stadt-muenster.de/dataset/bev%C3%B6lkerungsdaten-auf-ebene-der-kommunalwahlbezirke-2025), [CSV-Ressourcenbeschreibung mit Felddefinitionen und Lizenz](https://opendata.stadt-muenster.de/dataset/bev%C3%B6lkerungsdaten-auf-ebene-der-kommunalwahlbezirke-2025/resource/60f0576b-fafe-4110-a91b), [Originaldatei](https://opendata.stadt-muenster.de/sites/default/files/05515000_csv_kommunalwahl2024_vorinfo.csv).

Lizenz: **Datenlizenz Deutschland – Namensnennung – Version 2.0**, [Lizenztext](https://www.govdata.de/dl-de/by-2-0). Die konkrete CSV-Ressource nennt `dl-by-de/2.0` und als Namensnennung **Stadt Münster**. Bearbeitung für diesen Ausschnitt: Auswahl von 20 Zeilen, ergänzte Studien-ID, Entfernung der UTF-8-BOM und Ausgabe mit LF-Zeilenenden. Die vier fachlichen Spalten und ausgewählten Feldwerte bleiben erhalten.

## Inhalt und Grenzen

Die Originaldatei enthält 627 Zeilen: 33 Gebietsbezeichnungen × 19 Merkmale, jeweils `ZEIT=2024`. Die tatsächlichen Header lauten `ZEIT`, `RAUM`, `MERKMAL`, `WERT`. Vier Merkmale beschreiben Haushalte (insgesamt, eine Person, zwei Personen, drei und mehr Personen). Die übrigen 15 beschreiben wohnberechtigte Bevölkerung insgesamt, männlich bzw. weiblich und jeweils insgesamt oder in den Altersgruppen 0–15, 16–21, 22–64, 65 und mehr Jahre.

Wohnberechtigte sind nicht gleich Wahlberechtigte. `WERT` zählt je nach `MERKMAL` Haushalte oder Personen; die Einheit muss aus diesem Kontext gelesen werden. Überlappende Gesamt- und Teilgruppen sind keine unabhängigen Beobachtungen. Der Titel 2025 bezeichnet nicht den Stichtag der Bestandszahlen.

Die Ressourcenbeschreibung verwendet einleitend widersprüchlich „Bevölkerungswanderungsbewegungen“. Ihre anschließenden Felddefinitionen und die Merkmalsbezeichnungen beschreiben Bestände. Dieser Quellenwiderspruch bleibt dokumentiert; es wurden keine Datenwerte oder Quellmetadaten korrigiert. Eine fachliche Bewertung einzelner Werte steht aus.

## Auswahl und Integrität

Alle 627 Zeilen sind für den vorab geplanten Jahresfilter geeignet. Der [Offline-Sampler](../../../scripts/prepareMuensterCorpus.mjs) verwendet den vorab festgelegten Seed `sodpub-corpus-pilot-v1`: SHA-256 über UTF-8 `JSON.stringify([seed, sourceSha256, originalDataRowNumber])`, niedrigste 20 Hashes, anschließend ursprüngliche Reihenfolge. Zeilennummern sind 1-basiert ohne Header. `sourceSha256` bezieht sich auf sämtliche Originalbytes einschließlich BOM. Nur der Jahresvergleich verwendet `trim`; ausgegebene Werte bleiben unverändert. Die Auswahl wurde nicht nach Kategorienabdeckung, Fehlern oder SODPUB-Ergebnissen angepasst und ist kein repräsentativer Bevölkerungsquerschnitt.

- Original-SHA-256: `6281ec580abe1a4422644eaea2bcc7e4cc1ea3c2705566e48c040b07ffa54953`
- Veröffentlichte und nachgerechnete MD5: `2c1acbdb268cd59e1a1f97041c9770de`
- Ausschnitt-SHA-256: `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`
- [Ausschnitt](../../../examples/datasets/evaluation-candidates/K2-muenster-kommunalwahlbezirke-2024.csv), [Auswahlmanifest](K2-muenster-2024.selection.json), [Herkunft und Downloadbelege](K2-muenster-2024.intake.json).

Das Manifest hält Originalzeilen, Auswahlhashes, Skript-/Lockfile-Hash und Node-Version fest. Zwei Ausführungen erzeugten bytegleiche CSV- und Manifestdateien. Alle ausgewählten Feldwerte wurden zusätzlich gegen die Originaltabelle geprüft.

## Reproduktion und nächste Schritte

Der lokale Quellenstand liegt unter `data/corpus-candidates/K2-muenster-2026-10-02/`: `raw/` enthält Originaldatei, Katalog-, Ressourcen- und Lizenzseite mit Abrufbelegen. Dieses ignorierte Verzeichnis gehört nicht zum Repository und muss für das Studienarchiv separat gesichert werden. Ein späterer Download kann geändert sein; vor Reproduktion die Originalprüfsumme vergleichen.

```powershell
node scripts/prepareMuensterCorpus.mjs data/corpus-candidates/K2-muenster-2026-10-02/raw/population.csv data/corpus-candidates/K2-muenster-2026-10-02/reproduction-new
```

Das Zielverzeichnis muss neu sein. Für bytegleiche Manifeste dieselbe Skript-/Lockfile- und Node-Version sowie denselben Eingabedateinamen verwenden. Unter `ratings/` liegen getrennte leere R1/R2-Bögen: jeweils 105 Reparaturziele (fünf Header und 100 Zellen) und fünf Mappingziele. Die zusätzliche `study_row_id` dient ausschließlich der Zuordnung. Es wurden weder Personenurteile noch SODPUB-Vorschläge erzeugt. Als Nächstes sind zwei unabhängige Bewertungen, Konfliktklärung und fachliche Freigabe erforderlich; siehe [Bewertungsleitfaden](../assessment-guide.md).
