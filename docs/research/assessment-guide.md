# Unabhängige Bewertung und Probedurchlauf

Stand: **2026-10-01**. Arbeitsunterlagen für den vorgeschlagenen Piloten, keine erhobenen Urteile und kein validiertes Messinstrument. Ausgangspunkt ist der [Korpusplan](corpus-plan.md). Die Bewertenden benötigen fachliche Quellenkenntnis; zwei eingetragene Namen allein stellen keine unabhängige Referenz her.

## 1. Material und Rollen trennen

Die Studienleitung sichert je Quelle Original, Wörterbuch, Lizenzbeleg und den unveränderlichen Studienausschnitt. Beide Bewertenden erhalten identische Quellenunterlagen und dieselbe Rubrik, aber getrennte Arbeitskopien. Während der Erstbewertung sehen sie weder die andere Bewertung noch SODPUB-Vorschläge, Qualitätsscores oder spätere Teilnehmendenergebnisse. Rollenüberschneidungen und bereits vorhandene Kenntnis der Software offenlegen. Referenzen und erwartete Antworten nicht in das Teilnehmendenpaket aufnehmen.

Dateien und Pseudonyme beispielsweise `R1.json`, `R2.json` und `adjudication.csv` verwenden. Keine Klarnamen in den Beobachtungsdaten. Beide Erstfassungen mit Abgabezeit und Hash unverändert aufbewahren; spätere Korrekturen separat versionieren. Eine Konfliktbesprechung findet erst nach beiden abgeschlossenen Abgaben statt.

## 2. Vollständige leere Bögen erzeugen

Nach `npm run build -w @sodpub/core` aus dem Projektverzeichnis ausführen. Zielverzeichnisse vorher anlegen. Die `0` bezeichnet die erste Spalte mit eindeutigen, nichtleeren und unveränderlichen Zeilen-IDs; bei anderer Position entsprechend ändern.

```sh
node packages/core/dist/studyCli.js init-ratings data/study-pilot/datasets/D1/source.csv D1-population-2024 0 data/study-pilot/ratings/D1-R1.json
node packages/core/dist/studyCli.js init-ratings data/study-pilot/datasets/D1/source.csv D1-population-2024 0 data/study-pilot/ratings/D1-R2.json
```

Der Befehl liest nur lokale Daten. Er bindet den SHA-256 der Quelldatei und erzeugt genau ein Ziel pro Kopfzeile und Datenzelle. Doppelte oder leere Spaltennamen bleiben durch Positionsnummern unterscheidbar; Leerzeichen, führende Nullen und Zeilenumbrüche in Werten bleiben erhalten. Er lehnt ungültige Kodierung, uneinheitliche Zeilenbreite und ungeeignete IDs ab. Vorhandene Zieldateien werden nicht überschrieben. Exitcode 0 bedeutet erfolgreiche Erstellung, 2 einen Fehler.

`classification`, `acceptedValues`, `origin` und `evidence` sind zunächst `null`. Das gilt auch für die ID-Zellen: Die Software behauptet keine menschliche Prüfung. Das eigene Format `sodpub-study-rating-sheet-1` kann **nicht** als fertige Referenz eingefroren werden. Ausfüllen und Konfliktklärung erfolgen manuell; der Befehl prüft keine abgegebenen Einzelbewertungen und führt sie nicht automatisch zusammen.

## 3. Jedes Ziel anhand derselben Regeln bewerten

`before`, `kind`, `rowId`, `columnIndex` und `sourceSha256` unverändert lassen. `columnIndex` ist 0-basiert. Werte ausschließlich als JSON-Strings angeben: `"001"` ist nicht `"1"`, `""` ist ein leerer Wert, `null` bedeutet ein noch nicht ausgefülltes Feld. Reine Vorlieben für einen Schreibstil sind kein Fehlerbeleg.

| Feld | Eintrag |
|---|---|
| `classification` | `clean`: Original ist zulässig; `defect`: Original nach belegter Regel falsch und mindestens eine belegte Korrektur bekannt; `ambiguous`: Zulässigkeit oder Korrektur nicht hinreichend entscheidbar. |
| `acceptedValues` | Liste aller nach der Rubrik zugelassenen exakten Zeichenfolgen, ohne Duplikate. Bei `clean` muss `before` enthalten sein. Bei `defect` mindestens ein korrigierter Wert, niemals `before`. Bei `ambiguous` ist `[]` zulässig; diese Ziele werden unabhängig von der Liste aus Reparaturraten ausgeschlossen. |
| `origin` | Nur bei `defect`: `natural` für belegte Originalfehler oder `seeded` mit Verweis auf das getrennte Injektionsprotokoll. Sonst im Einzelbogen `null`; in der finalen Referenz das Feld weglassen. |
| `evidence` | Nichtleerer Beleg mit lokalem Dokument/Pfad, Seite/Felddefinition und konkreter Begründung. Bei Ungewissheit fehlende Information und Klärungsbedarf nennen. „SODPUB sagt das“ ist keine Referenz. |

Auch saubere Zellen und unveränderte Header brauchen eine Begründung. Für gleichartige Ziele darf eine gemeinsame dokumentierte Regel zitiert werden, sofern sie tatsächlich auf jedes Ziel angewandt wurde. Die ID-Zellen müssen nach Prüfung `clean` sein und ausschließlich die unveränderte ID akzeptieren. Andernfalls die Quellenaufbereitung vorab korrigieren und neue Bögen erzeugen, statt die ID später als Reparaturziel zu verwenden.

Besondere Fälle:

- Ein gültiger Fehlwertcode, ein leerer unbekannter Messwert, ein negativer Betrag oder eine führende Null ist nicht allein wegen seines Aussehens fehlerhaft. Ohne belegte Korrektur kein reparierbarer `defect`.
- Ein fachlich falscher Wert ohne ermittelbaren Sollwert wird für diesen Reparaturscorer `ambiguous`; den fachlichen Mangel trotzdem im Beleg beschreiben. Diese Einschränkung später berichten.
- Geometrie-, Einheiten- oder Datumskonvertierungen nur mit gesicherter Semantik zulassen. Keine unbekannten Uhrzeiten oder Koordinatensysteme ergänzen.
- Zulässige alternative Schreibweisen vorab festhalten. JSON ermöglicht exakte Leerzeichen und `\n`; Tabellenkalkulationen können diese sowie führende Nullen unbemerkt verändern.

Nach Abschluss `assessorId`, `completedAt` (UTC), `sourceEvidence` (Liste von `{ "file": "...", "sha256": "..." }`), `independenceDeclaration` (tatsächliche Arbeitsbedingungen) und `status: "completed"` ausfüllen. Das ist eine dokumentierte Selbstauskunft, keine technische Bestätigung der Unabhängigkeit.

## 4. Unterschiede klären und Referenz erzeugen

Die [Konfliktvorlage](assessment-adjudication.template.csv) enthält nur Spaltenüberschriften. Eine Zeile je abweichendem Ziel eintragen. Zielschlüssel ist `(kind, rowId oder leer, columnIndex)`. Abweichend sind unterschiedliche Klassifikation, Menge akzeptierter Werte oder Fehlerherkunft; Reihenfolge der akzeptierten Werte ist unerheblich. Unterschiedliche Belegtexte separat prüfen und als Belegkonflikt dokumentieren, wenn sie einander widersprechen.

Für den gemeinsamen Bericht festhalten: Zahl vollständig doppelt bewerteter Ziele, Zahl der Klassifikationsabweichungen und Zahl aller inhaltlich abweichenden Ziele. Beide Anteile mit dem gemeinsamen Nenner berichten; Überschneidungen nicht addieren. Header/ID-Zellen gesondert kenntlich machen. Diese deskriptiven Angaben sind kein automatisch berechneter Reliabilitätskoeffizient.

Beide Originalurteile zitieren, Belege diskutieren und eine gemeinsame Entscheidung mit verantwortlicher Person und Datum dokumentieren; nötigenfalls eine dritte fachkundige Person hinzuziehen. Keine automatische Mehrheitsentscheidung und kein Anpassen an spätere Softwareausgaben. Ungeklärte Ziele bleiben `ambiguous`. Auch ein vollständiges Einvernehmen ohne Konflikte braucht einen Abschlussvermerk und die beiden erhaltenen Erstbewertungen.

Danach manuell `reference.json` im [bestehenden Referenzformat](study-tools.md) erzeugen: `schemaVersion: "sodpub-study-reference-1"`, dieselben `datasetId`, `sourceSha256`, `rowIdColumn`, mindestens zwei unterschiedliche `assessors`, nichtleerer `adjudication`-Verweis und sämtliche entschiedenen `targets`. Einzelbogenfelder wie `status` oder `assessorId` nicht als Referenzfelder übernehmen. Bei Headern `rowId` weglassen, bei Nichtdefekten `origin` weglassen. Vor dem Freeze validieren:

```sh
node packages/core/dist/studyCli.js score data/study-pilot/datasets/D1/reference.json data/study-pilot/datasets/D1/source.csv data/study-pilot/datasets/D1/source.csv
```

Ein gültiger Referenz-Prüflauf liefert Exitcode 0; beim identischen Original werden keine Reparaturen behauptet. Vollständige Abdeckung und Übereinstimmung mit der Quelle werden geprüft, die fachliche Richtigkeit der Urteile nicht. Den ausgegebenen Score dieses technischen Prüflaufs nicht als Teilnehmerergebnis erfassen.

## 5. Metadaten und Nachvollziehbarkeit

Die [Bewertungsmatrix](assessment-outcomes.template.csv) mit der [Instrumentvorlage](study-instruments.template.md) verwenden. Vor Datenerhebung je Dataset M1–M8 ausformulieren: erwarteter Inhalt, Quellenbeleg, Anwendung und zulässige Varianten. Pro späterem Aufgabenpaket erhalten R1 und R2 getrennte Kopien mit derselben neutralen Paket-ID. `runId` und Bedingung erst über eine getrennte Zuordnung für die Analyse verbinden; erkennbare Werkzeugmerkmale und gescheiterte Verblindung dokumentieren.

Vorgeschlagene Auswertungsregel für die Planprüfung:

- Metadaten je anwendbarem Item als `valid`, `invalid` oder `missing` bewerten. `not-applicable` nur nach der vorab festgelegten Dataset-Regel; fehlende Ausgabe ist keine Inapplicability. Je Aufgabe Anzahl gültiger Items / Zahl anwendbarer Items sowie alle Kategorien berichten. Bei Nenner 0 kein Anteil. Nicht bewertete Aufgaben bleiben als fehlende Ratings sichtbar.
- Auditfragen je Item als `correct`, `partially-correct`, `incorrect` oder `not-answerable` ausweisen, einschließlich Zeit und Beleg. Kein beliebiges halbes Gewicht für Teilantworten; zunächst Kategorien zählen. Für A3 vorab gemeinsame Bearbeitungsentscheidungen bewerten; falls das Vorhandensein von Vorschlägen Teil der Frage bleibt, den Anwendbarkeitsunterschied zwischen Bedingungen ausdrücklich berichten, nicht Baselines automatisch bestrafen.
- C1–C4 einzeln als 1–7 bzw. fehlend/nicht beantwortbar beschreiben; keine erfundene Validierung oder nachträgliche Skalenbildung.

Auditfragen brauchen eine zeitliche Trennung: Vorab Auswahlregel, Zeitlimit, Rubrik und bekannte Quellenfakten einfrieren. Welche Änderungen eine Person tatsächlich vornimmt, ist vorher unbekannt. Nach der Aufgabe erstellt eine gesonderte bewertende Person die ausgabeabhängigen Sollantworten aus Original, Enddatei und erhaltenen Prozessbelegen; Zeitpunkt und fehlende Belege protokollieren. Diese Antworten sind nachgelagerte Urteile, keine vorab bekannten Wahrheiten. Eine Schlussdatei kann Änderungen belegen, aber keine nicht aufgezeichneten Gründe oder verworfenen Vorschläge. `not-answerable` bleibt in solchen Fällen sichtbar.

Getrennte Urteile und Konfliktentscheidungen als Zusatzbelege der Beobachtung erfassen. Die aktuelle CLI sichert deren Hashes; sie berechnet weder Metadaten- noch Audit- oder Fragebogenergebnisse automatisch.

## 6. Gemeinsame Aufgabenanweisung zur Übernahme in A/B/C

> Prüfen Sie den bereitgestellten Datenausschnitt mithilfe der mitgelieferten Quellenunterlagen. Korrigieren Sie nur Werte und Spaltenbezeichnungen, deren Fehler und Korrektur Sie begründen können. Lassen Sie ungeklärte Werte erkennbar offen. Bewahren Sie sämtliche Zeilen, die Reihenfolge der Spalten und die Zuordnungs-IDs. Erstellen bzw. prüfen Sie die beschreibenden Metadaten und dokumentieren Sie Ihre wesentlichen Entscheidungen und offenen Fragen. Geben Sie die endgültige CSV, die Metadaten und Ihre Bearbeitungsnachweise ab. Auch ein unveränderter Datensatz ist ein zulässiges Ergebnis. Falls Sie nicht fertig werden, geben Sie den aktuellen Stand und den Grund an.

Identische Anforderungen, Quellen und Hilfechancen für alle Bedingungen vorsehen. Keine SODPUB-spezifischen Artefaktnamen als allgemeine Erfolgskriterien verlangen. Ergänzungen je Werkzeug, erlaubte Programme, Pausen, Zeitlimit und Veröffentlichungsschritt vorab festlegen. Reale Veröffentlichung ist nicht Teil dieser neutralen Anweisung; wenn sie untersucht werden soll, braucht sie ein ausdrückliches gemeinsames Erfolgskriterium und eine funktionsfähige Umgebung.

## 7. Technische Probe und fachlicher Pretest

| Prüfschritt | Erfolgskriterium / Nachweis |
|---|---|
| Getrennte Übungsdaten | `examples/research/` oder neuer ausdrücklich synthetischer Übungskorpus; keine sechs Hauptquellen verwenden. |
| Referenzarbeit | Zwei Personen können Klassifikation, akzeptierte Werte und Belege anwenden; Schwierigkeiten und benötigte Zeit tatsächlich protokollieren. |
| Werkzeuge A/B/C | Gleiche CSV-Struktur lässt sich importieren/exportieren; Zeilen-IDs bleiben erhalten; Metadaten/Nachweise sind abgebbar. |
| Zeitmessung | Einheitlicher Start: vollständiges Aufgabenpaket freigegeben; Ende: Abgabe oder festgelegtes Limit. Pausen und Hilfe separat erfassbar. Vorschlag für Aufgabenlimit: 30 Minuten, vor Hauptstudie bestätigen. |
| Technische Evidenz | Synthetische Sammlung einfrieren, leere Beobachtungen erzeugen, Probeausgabe analysieren; absichtlich veränderte Quelle wird abgewiesen. |
| Ergebnisdarstellung | Fehlende Ausgabe, Timeout, unentscheidbare Werte und fehlerfreie Quelle erscheinen ohne erfundene Nullwerte oder Erfolgsurteile. |
| Anpassungen | Verständnis-/Aufwandsprobleme vor Hauptstudie beheben, Protokolländerungen datieren; Probenbeobachtungen getrennt behalten. |

Die sechs unterschiedlichen Quelldateien des Freeze-Formats bleiben auch für eine komplette synthetische Sammlung erforderlich. Ein einzelner Fixture-Prüflauf erprobt nur den Scorer. Ein erfolgreicher Softwaretest ersetzt weder den fachlichen Pretest noch tatsächliche unabhängige Bewertungen.
