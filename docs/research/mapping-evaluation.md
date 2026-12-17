# Unabhängige Evaluation semantischer Spaltenzuordnungen

Stand: **2026-10-02**, implementierte Vorbereitung und deskriptive Auswertung von Vorschlägen sowie gespeicherten Reviewentscheidungen. Reale Referenzurteile und Teilnehmendenbeobachtungen stehen noch aus. Dieses Verfahren ergänzt den [empirischen Ablauf](empirical-evaluation.md) und prüft den [vorhandenen Spaltenmapper](../architecture/semantic-mapping-review.md). Es misst direkte Spalteneigenschaften, keine allgemeine Ontologieäquivalenz und keine automatische Modellierung verschachtelter Ressourcen.

## Bewertungsgegenstand vorab festlegen

Eine Spalte kann einen formal passenden Namen tragen, fachlich aber zu einem anderen Gegenstand gehören. Beispielsweise muss ein Koordinatenwert in einer Ereignistabelle nicht unmittelbar eine Eigenschaft des Ereignisses sein. Der Zeilenbezug und die Bedeutung der Spalte gehören deshalb in die unabhängige Referenz. Zulässige Eigenschaften werden anhand von Quellen und Vokabulardefinitionen festgelegt, nicht aus SODPUB-Vorschlägen abgeleitet.

Für diesen Softwarebenchmark wird eine feste CSV verwendet. Die Workbench schlägt Zuordnungen nach der Datenprüfung vor: Für einen Vergleich mit ihr muss genau der dort verwendete verbesserte CSV-Stand gesichert und bewertet werden. Eine Referenz zur ursprünglichen Datei ist nach einer Änderung nicht automatisch gültig. Der Quellhash bindet sämtliche Werte und Kopfzeilen, auch bei gleichen Spaltenpositionen. Unterschiedliche Teilnehmendenausgaben dürfen nicht stillschweigend mit derselben Referenz ausgewertet werden.

Vor der Bewertung Aufgabenbeschreibung, Zeilenbezug, Quellwörterbuch, gewünschte Granularität und Umgang mit Hilfsspalten festlegen. Gegebenenfalls eine separate, dokumentierte Benchmarkdatei ohne künstliche Studien-ID erstellen; diese dann unverändert bewerten. Der Scorer verlangt vollständige Spaltenabdeckung und bietet keinen nachträglichen Ausschluss unbequemer Spalten.

## Getrennte Erstbewertungen

Nach `npm run build -w @sodpub/core` und Anlegen des Zielverzeichnisses:

```sh
node packages/core/dist/studyCli.js init-mapping-ratings data/mapping-study/source.csv D1-mapping data/mapping-study/R1.json
node packages/core/dist/studyCli.js init-mapping-ratings data/mapping-study/source.csv D1-mapping data/mapping-study/R2.json
```

Jeder Bogen enthält genau eine Position pro Spalte, den Originalnamen und den Quellhash. Doppelte und leere Namen bleiben unterscheidbar. Klassifikation, Eigenschaften, Kontext und Belege bleiben leer; es werden keine Modellvorschläge angezeigt und keine Urteile erzeugt. Beide fachkundigen Personen erhalten die vollständige CSV und Quellenunterlagen, aber weder die Vorschläge noch den jeweils anderen Bogen. Vorhandene Kenntnisse des Mappers und Rollenüberschneidungen offenlegen.

| Feld je Spalte | Bewertungsregel |
|---|---|
| `columnIndex`, `sourceName` | Unveränderte 0-basierte Position und Originalbezeichnung. |
| `classification: "assignable"` | Mindestens eine direkte Eigenschaft ist im festgelegten Zeilenkontext fachlich zulässig. |
| `classification: "no-assignment"` | Eine direkte Zuordnung ist im festgelegten Kontext nicht zulässig; beispielsweise weil eine andere Ressourcenstruktur benötigt wird. Mit Beleg begründen. |
| `classification: "ambiguous"` | Bedeutung oder Zeilenbezug reichen für ein belastbares Urteil nicht aus. Aus Präzision und Abdeckung ausgeschlossen, aber sichtbar gezählt. |
| `acceptedPropertyIris` | Bei `assignable` nichtleere Liste vollständiger HTTP(S)-IRIs ohne Duplikate; zulässige Alternativen, keine gemeinsam erforderliche Kombination. Sonst `[]`. Keine verkürzten Präfixnamen. |
| `entityContext` | Was beschreibt die Zeile, und welche Rolle spielt diese Spalte? Nichtleer, auch bei Ungewissheit. |
| `evidence` | Konkreter Quellen-/Definitionsverweis und Begründung der Entscheidung. Bei Ungewissheit benennen, welche Information fehlt. |

Auch Eigenschaften außerhalb des SODPUB-Katalogs dürfen unabhängig als zulässig beurteilt werden. Sie werden später als fehlende Katalogabdeckung sichtbar. Nicht allein wegen einer fehlenden Katalogeigenschaft `no-assignment` wählen. HTTP und HTTPS werden nicht stillschweigend gleichgesetzt; zulässige Varianten müssen begründet in der Referenz stehen. Die Software prüft IRI-Form und Konsistenz, nicht die tatsächliche Definition, Erreichbarkeit oder Eigenschaftsart einer externen IRI.

Zum Abschluss `assessorId`, UTC-`completedAt`, `independenceDeclaration`, `evidenceKind` (`synthetic` für Proben, `observed-pilot` für echte Referenzarbeit) und `status: "completed"` ausfüllen. Beide Erstfassungen unverändert mit Hash erhalten. Das Blattformat `sodpub-mapping-rating-sheet-1` ist absichtlich keine gültige Referenz.

## Konfliktklärung und fertige Referenz

Erst nach beiden Abgaben Klassifikation, Mengen akzeptierter Eigenschaften und Kontext/Begründung vergleichen. Abweichungen mit beiden Ausgangsurteilen, Belegen, Entscheidung, verantwortlicher Person und Datum protokollieren. Unlösbare Fälle bleiben `ambiguous`. Zahl der doppelt bewerteten Spalten und Klassifikations-/Eigenschaftsabweichungen mit Nenner berichten; keine automatisch behauptete Reliabilität.

Die fertige Referenz verwendet:

```json
{
  "schemaVersion": "sodpub-mapping-reference-1",
  "datasetId": "D1-mapping",
  "sourceSha256": "REPLACE_WITH_EXACT_SOURCE_SHA256",
  "scope": "direct-column-property",
  "evidenceKind": "observed-pilot",
  "assessors": ["R1", "R2"],
  "adjudication": "REPLACE_WITH_RETAINED_ADJUDICATION_EVIDENCE",
  "targets": []
}
```

Dieses Strukturschema ist bewusst unvollständig: `targets` muss die entschiedenen Felder jeder Spalte enthalten. Quellhash und Dataset-ID aus den Bögen übernehmen. Auf Belege einschließlich Pfad/Hash verweisen und die menschlichen Urteile tatsächlich durchführen; eingetragene Namen beweisen keine Unabhängigkeit. Ein ausgefülltes **synthetisches** Beispiel liegt in [mapping-reference.json](../../examples/research/mapping-reference.json).

Referenz, Erstbewertungen, Klärungsprotokoll, Quellen, Softwarestand und Kennzahlendefinitionen vor Betrachtung der Vorschläge sichern. Ihre Hashes in den prospektiven Analyseplan aufnehmen. Der bestehende Studien-Freeze bindet den Plan, prüft aber darin genannte Mappingdateien nicht automatisch. Diese Dateien separat archivieren und die aufgeführten Hashes vor jeder Auswertung zusätzlich kontrollieren. Der Mappingbericht prüft Quellenbindung und interne Konsistenz; er beweist weder eine frühere Referenzfestlegung noch authentische menschliche Urteile.

## Vorschläge erfassen und auswerten

```sh
node packages/core/dist/studyCli.js capture-mappings data/mapping-study/source.csv D1-mapping data/mapping-study/capture.json
node packages/core/dist/studyCli.js score-mappings data/mapping-study/reference.json data/mapping-study/source.csv data/mapping-study/capture.json data/mapping-study/report.json
```

`capture-mappings` führt den bestehenden Mapper mit dem vollständigen CSV-Profil und allen Werten aus. Es verändert keine Anwendungsjobs, erweitert keine Mappingregeln und trifft keine Reviewentscheidung. Der deterministische Snapshot enthält Dataset-ID, Quellhash, Methoden-/Katalogversion, Katalog samt Hash und alle Kandidaten nach Spaltenposition. Er beschreibt eine neue lokale Softwareausführung, nicht rückwirkend die Oberfläche einer Person. Native `semantic-mapping-suggestions.json`-Exporte sind kein direkt akzeptiertes Capture-Format.

`score-mappings` verlangt vollständige, eindeutige Referenzen und Captures mit identischem Quellhash, Dataset und Spaltenbezug. Unbekannte Methoden-/Katalogversionen, veränderte Kataloge, doppelte oder widersprüchliche Kandidaten führen zu einem Fehler. Es wertet die gespeicherten Kandidaten aus, ohne Sollantworten aus dem Mapper herzuleiten. Report-Hashes identifizieren die gelesenen Referenz-/Capturebytes; sie authentifizieren nicht deren Herkunft. Bei einer anderen Methodenversion den passenden archivierten Evaluator verwenden.

| Kennzahl | Definition |
|---|---|
| `candidatePrecision` | Zulässige Kandidaten / alle vorgeschlagenen Kandidaten auf entscheidbaren Spalten. Vorschläge auf `no-assignment`-Spalten zählen als falsch. |
| `proposalCoverage` | Entscheidbare Spalten mit mindestens einem Kandidaten / alle entscheidbaren Spalten. Misst reine Vorschlagshäufigkeit, keine Richtigkeit. |
| `assignableCoverage` | Zuordenbare Spalten mit mindestens einem zulässigen Kandidaten / alle zuordenbaren Spalten, einschließlich solcher außerhalb des Katalogs. |
| `inCatalogAssignableCoverage` | Derselbe Trefferzähler / zuordenbare Spalten mit mindestens einer zulässigen Eigenschaft im festgehaltenen Katalog. Immer zusammen mit allgemeiner Abdeckung und Zahl außerhalb des Katalogs berichten. |
| `noAssignmentAbstentionRate` | `no-assignment`-Spalten ohne Kandidaten / alle `no-assignment`-Spalten. |
| `singletonPrecision` | Richtige Einzelvorschläge / entscheidbare Spalten mit genau einem Vorschlag. Keine Top-1-Kennzahl für mehrdeutige Kandidatenlisten. |

Zähler, Nenner und einzelne Spaltenurteile bleiben im Bericht sichtbar. Mehrere Kandidaten werden einzeln bewertet; ein zulässiger Kandidat macht weitere falsche Kandidaten nicht richtig. Bei mehreren zulässigen Alternativen genügt eine für die Spaltenabdeckung. Ungeklärte Spalten und ihre Vorschläge werden separat gezählt. Nenner 0 ergibt `null`. Es gibt keine Signifikanztests, automatischen Korpusmittelwerte oder behaupteten kalibrierten Konfidenzen.

Eine explizit fehlende Vorschlagsdatei bleibt ein fehlender Befund:

```sh
node packages/core/dist/studyCli.js score-mappings data/mapping-study/reference.json data/mapping-study/source.csv --no-capture data/mapping-study/missing-report.json
```

Das liefert `no-capture` mit unbekannten Kennzahlen. Ein vorhandener Capture mit leeren Kandidatenlisten ist dagegen echte Abstention und wird bewertet. Ein versehentlich falscher oder unlesbarer Dateipfad ist ein Ausführungsfehler. Alle drei Befehle erstellen UTF-8-Dateien exklusiv und überschreiben nichts. Exitcode 0 bedeutet erfolgreiche Befehlsausführung, auch bei ungünstigem oder fehlendem Befund; 2 bedeutet Ausführungs-/Evidenzfehler.

## Synthetische Probe

Ein neues Zielverzeichnis anlegen und aus dem Repository ausführen:

```sh
node packages/core/dist/studyCli.js capture-mappings examples/research/mapping-source.csv synthetic-mapping data/mapping-practice/capture.json
node packages/core/dist/studyCli.js score-mappings examples/research/mapping-reference.json examples/research/mapping-source.csv data/mapping-practice/capture.json data/mapping-practice/report.json
```

Erwartet: sechs Spalten, davon eine ungeklärt; vier bewertbare Kandidaten, zwei zulässig; Kandidatenpräzision 0,5; Abdeckung zuordenbarer Spalten 2/3. Eine zuordenbare Spalte liegt außerhalb des Katalogs. Eine der zwei Spalten ohne zulässige direkte Zuordnung erhält fälschlich einen Vorschlag. Diese Zahlen und die Beispiel-IRI `https://example.org/amount` sind ausdrücklich synthetisch und belegen keine empirische Mappingqualität.

## Prüfaufwand und menschliche Endentscheidungen

Die Vorschlagsauswertung und die Auswertung gespeicherter menschlicher Entscheidungen sind getrennte Befehle. Für die Endentscheidungen aus einem erhaltenen SODPUB-Evidenzpaket ausführen:

```sh
node packages/core/dist/studyCli.js score-mapping-review data/mapping-study/reference.json data/job/improved/dataset_improved.csv data/job/metadata/semantic-mapping-review.json data/job/metadata/csvw-metadata.json data/mapping-study/review-report.json
```

Die Beispielpfade durch die tatsächlichen lokalen Pfade ersetzen. Die Referenz muss genau zum verbesserten CSV-Stand passen. Es werden der aktuelle gespeicherte Entscheidungssatz, Quellhash, Methoden-/Katalogversion, Zeitstempel, Actor/Rationale, sämtliche Spaltenpositionen und kompatible Eigenschaften geprüft. Zusätzlich müssen CSVW-Hash, Spaltennamen und tatsächlich eingetragene Eigenschaften mit dem Review übereinstimmen. Die bisherigen History-Einträge werden nicht als zusätzliche Beobachtungen ausgewertet. Ein vorhandener historischer Export bleibt historisch: Der Befehl fragt keinen Live-Job ab und bestätigt nicht dessen gegenwärtigen Zustand.

| Kennzahl | Bedeutung |
|---|---|
| `assignmentPrecision` | Zulässige bestätigte Eigenschaften / bestätigte Eigenschaften auf entscheidbaren Spalten. |
| `assignableCoverage` | Korrekt zugeordnete Spalten / alle laut Referenz zuordenbaren Spalten, einschließlich außerhalb des Katalogs liegender Eigenschaften. |
| `justifiedRejectionRate` | Explizit verworfene Zuordnungen auf `no-assignment`-Spalten / alle `no-assignment`-Spalten. |

`pending` wird separat gezählt und ist keine fachlich bestätigte Ablehnung. Akzeptierte Eigenschaften bei ungeklärter Referenz bleiben sichtbar, gehen aber nicht in die Präzision ein. Fehlzuordnungen sowie abgelehnte, eigentlich zuordenbare Spalten werden separat gezählt. Nenner 0 ergibt `null`; es gibt keinen Gesamtscore. `status: "scored"` sagt nur, dass die Auswertung ausgeführt wurde, nicht, dass alle Entscheidungen abgeschlossen oder richtig sind.

Das Ergebnis enthält Referenz-, Review-, Quell- und CSVW-Hashes. Vorhandene Reports werden nicht überschrieben. Fehlende oder widersprüchliche Artefakte führen zu Exitcode 2 und keinem neuen Bericht; ein gültiger Bericht mit schlechten oder offenen Entscheidungen liefert Exitcode 0. Fehlende Review-Ausgaben zusätzlich im Aufgabenprotokoll festhalten, statt die Aufgabe aus der Studienauswertung zu entfernen. Es werden weder bestätigte Eigenschaften nachträglich verändert noch Veröffentlichungsfreigaben erteilt. Pseudonyme und Zeitstempel im Artefakt authentifizieren keine menschliche Identität oder unabhängige Bewertung. Der Befehl unterstützt den vorhandenen SODPUB-Reviewexport; Baseline-Formate benötigen einen gesonderten, vorab festgelegten Bewertungsweg.

Die CSVW-Prüfung betrifft die direkte `propertyUrl`-Zuordnung jeder Spalte im SODPUB-Export, keine vollständige CSVW-Konformität oder RDF-Materialisierung. Geerbte `propertyUrl`-Vorgaben auf Tabellen-/Schemaebene werden abgewiesen, damit eine offene Spalte nicht unbemerkt eine Eigenschaft erbt.

Für den tatsächlichen Zeitaufwand die [manuelle Beobachtungsvorlage](mapping-review-observation.template.csv) getrennt führen: beobachteter Start/Ende, Pausen, aktive Mapping-Prüfzeit, Hilfe, Entscheidungen und Evidence-Hashes. Fehlende Zeiten leer lassen; kein Ableiten aus der Capture-Laufzeit oder dem Speicherzeitstempel des Reviews.

Pro Spalte und Aufgabe eine Zeile verwenden; aufgabenweite Zeitfelder nur in der ersten Zeile eintragen, nicht beim Aggregieren über Spalten vervielfachen. Zeit- und Abschlussregeln vorab in den [Analyseplan](study-analysis-plan.template.md) übernehmen. Die Beobachtungsvorlage wird weiterhin manuell geprüft und ausgewertet. Als `supplementalEvidence` können ihre Bytes und der separate Reviewbericht im bestehenden Beobachtungsworkflow gesichert werden; dessen 36-Aufgaben-Analyse aggregiert diese Mappingkennzahlen nicht automatisch.
