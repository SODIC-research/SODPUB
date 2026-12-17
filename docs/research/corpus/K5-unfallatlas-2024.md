# K5: Unfallatlas Sachsen 2024 — gesicherter Evaluationskandidat

Stand: **2026-10-02**. Dataset-ID `K5-unfallatlas-sachsen-2024`. Status: technisch vorbereitet, **unabhängige Urteile und Studienfreigabe fehlen**. Keine Zuordnung zu einem endgültigen D1–D6-Studienplatz.

Der [Ausschnitt](../../../examples/datasets/evaluation-candidates/K5-unfallatlas-sachsen-2024.csv) enthält 20 tatsächlich veröffentlichte Unfallbeobachtungen. Er ist von der synthetischen Entwicklungsdatei `examples/datasets/accidents-sample.csv` getrennt. Es wurden keine SODPUB-Vorschläge oder Reparaturscores für diesen Kandidaten erzeugt und keine Regeln daran angepasst.

## Herkunft, Lizenz und Veränderungen

**Quellenvermerk:** Statistische Ämter des Bundes und der Länder, Unfallatlas, Unfallorte 2024. [Originaldatensatz als CSV-ZIP](https://www.opengeodata.nrw.de/produkte/transport_verkehr/unfallatlas/Unfallorte2024_EPSG25832_CSV.zip), bereitgestellt über OpenGeodata.NRW; [Katalogeintrag](https://opendata.hessen.de/dataset/unfallatlas) des Hessischen Statistischen Landesamts. Abruf: 02.10.2026. Lizenz: **Datenlizenz Deutschland – Namensnennung – Version 2.0**, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0). Die Daten wurden verändert: Auswahl Sachsen/2024, sechs Felder, 20 Zeilen, zusätzliche Studien-ID und neue CSV-Serialisierung. Übernommene Feldzeichenfolgen und Header bleiben unverändert. Diesen Quellenvermerk einschließlich Änderungen bei Weitergabe erhalten; Apache-2.0 des Programmcodes ersetzt die Datenlizenz nicht.

Die gesicherte Katalogantwort weist `dl-by-de/2.0` ausdrücklich an der verwendeten **CSV-ZIP-Ressource** aus. Dieser Katalogcode bezeichnet dieselbe im Quellenvermerk ausgeschriebene Datenlizenz. Ein Lizenztext und die konkrete Ressourcenzuordnung wurden separat gespeichert. Die Herkunftsnachweise bestätigen keinen empirischen Erfolg oder eine behördliche Billigung von SODPUB.

Die [Intake-Datei](K5-unfallatlas-2024.intake.json) enthält URLs, Abrufzeiten, Größen und Hashes aller vier Downloads: Katalogantwort, ZIP, deutsches Codebuch und Lizenztext. Das Codebuch wurde direkt vom gleichen amtlichen Downloadserver bezogen; der Katalog verlinkt zusätzlich eine englische Fassung. Die verwendete deutsche Beschreibung trägt den Stand **10.06.2025**.

## Auswahl und fachlicher Kontext

Das [amtliche Codebuch](https://www.opengeodata.nrw.de/produkte/transport_verkehr/unfallatlas/DSB_Unfallatlas.pdf) weist Sachsen als `ULAND = 14` aus. Die sechs im Korpusplan vorgesehenen Rollen werden durch folgende Originalfelder umgesetzt:

| Feld | Bedeutung / Prüfkontext |
|---|---|
| `study_row_id` | Zusätzliche unveränderliche Studienkennung aus der ursprünglichen Datenzeilennummer. |
| `ULAND` | Bundesland; dieser Ausschnitt enthält nur Sachsen. Keine Gemeinde- oder Kreiskennung. |
| `UMONAT` | Unfallmonat; führende Nullen erhalten. |
| `USTUNDE` | Stundenkategorie; keine vollständige Uhrzeit oder Zeitzonenangabe. |
| `UWOCHENTAG` | Kodierter Wochentag; laut Codebuch beginnt die Zuordnung bei Sonntag, nicht Montag. |
| `UKATEGORIE` | Unfallkategorie nach schwerster Unfallfolge. |
| `UART` | Unfallart; nicht mit dem separat definierten Unfalltyp verwechseln. |

Die genauen Codes anhand des gesicherten Codebuchs bewerten. Monat, Stunde und Wochentag ergeben kein eindeutig bestimmbares Unfalldatum. Ein Unfall ist eine Beobachtung; Spalten sind keine unabhängigen Fälle. Die konstante Gebietskennung bleibt als vorab vorgesehenes Kontextfeld enthalten. Der Unfallatlas beschreibt Unfälle mit Personenschaden und ist kein vollständiger Korpus sämtlicher Straßenverkehrsunfälle. Diese Begrenzungen gehören in die späteren Metadaten und die Interpretation.

Die Originaltabelle enthält **268.519 Zeilen**. Der vorab vorgesehene Filter `ULAND = 14` und `UJAHR = 2024` ergibt **12.847 Zeilen**. Unter diesen wurden 20 anhand des Seeds `sodpub-corpus-pilot-v1`, des Originaltabellenhashs und der ursprünglichen 1-basierten Datenzeilennummer ausgewählt. Auswahl der kleinsten Hashes, anschließend Wiederherstellung der Originalreihenfolge. Der Tabellenhash bezieht sich auf die extrahierte CSV, nicht auf das ZIP. Feldwerte oder vermeintliche Fehler spielen keine Rolle bei der Auswahl. Eine Planänderung war nicht erforderlich.

Das [Auswahlmanifest](K5-unfallatlas-2024.selection.json) hält Filter, Originalspaltenpositionen, Hashes, Originalzeilennummern und die unveränderte Originalkennung `UIDENTSTLAE` zur Rückverfolgung fest. Die sechs übernommenen Werte werden weder numerisch konvertiert noch getrimmt; Leerwerte und auffällige Codes würden ebenfalls erhalten. Zeilen-ID und Serialisierung sind dokumentierte Aufbereitungsschritte, keine Reparaturen.

## Archiv und Wiederholbarkeit

| Objekt | SHA-256 |
|---|---|
| Original-ZIP | `4a321fbde7cac6344a6ee1f8926ceb2a585b2adb3bcf301ad4fb85bb9abb4813` |
| Original-CSV | `9f8d523ed0a3358fbef2ce48d3bd5d1fa0ea605e28306db977f01f9473379fa1` |
| Ausschnitt | `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926` |

Lokal liegen Rohdaten und Arbeitsunterlagen unter `data/corpus-candidates/K5-accidents-2026-10-02/`. `raw/` enthält die Downloads mit Einzelbelegen, `extracted/csv/` die Original-CSV und `schema.ini`. Beide Dateien wurden byteweise über ihre Hashes mit den ZIP-Inhalten verglichen; der zusätzliche ZIP-Eintrag ist lediglich das Verzeichnis `csv/`. `prepared/` enthält den Ausschnitt und das Auswahlmanifest, `replay/` eine bytegleiche zweite Ausführung.

Das ignorierte `data/`-Verzeichnis separat sichern: Es ist nicht Bestandteil eines normalen Git-Checkouts. Der kleine Ausschnitt sowie die verlinkten Herkunfts-/Auswahlunterlagen liegen im Repository. Git-Zeilenendenkonvertierung ist für diese hashgebundenen Dateien deaktiviert. Es wurde kein Release veröffentlicht.

Nach Sicherung und Hashprüfung des Originalarchivs, Extraktion und Installation der bestehenden Projektabhängigkeiten:

```powershell
node scripts/prepareAccidentCorpus.mjs data/corpus-candidates/K5-accidents-2026-10-02/extracted/csv/Unfallorte2024_LinRef.csv data/corpus-candidates/K5-accidents-2026-10-02/new-replay
```

Das Ausgabe-Elternverzeichnis muss existieren; der neue Unterordner darf noch nicht vorhanden sein. Der Offline-Sampler schreibt `source.csv` und `selection.json`, verwendet strikte UTF-8-Dekodierung und lehnt unvollständige/mehrdeutige Feldstrukturen ab. Er prüft nicht die fachliche Richtigkeit der Codes. Skript-/Dependency-Lock-Hash und Node-Version bleiben im Auswahlmanifest erhalten. Ein anderer Datenstand benötigt neue Nachweise und eine dokumentierte Studienentscheidung, statt stillschweigend diesen Snapshot zu ersetzen.

## Bewertungsstand und nächste Arbeit

Vier getrennte leere Bögen liegen lokal in `ratings/`: `repair-R1.json`, `repair-R2.json`, `mapping-R1.json`, `mapping-R2.json`. Je Reparaturbogen sind 147 Kopfzeilen-/Zellziele vorhanden, je Mappingbogen sieben Spalten. Namen, Zeitangaben und Urteile wurden nicht erfunden oder vorbefüllt.

Zwei fachkundige Personen müssen anhand identischer Quellen getrennt bewerten und Abweichungen klären. Metadaten-Erwartungen müssen den Ausschnitt, die kodierten Merkmale, den Quellenvermerk und die eingeschränkte Grundgesamtheit korrekt beschreiben. Die spätere Quelle für einen Mappingvergleich muss exakt zur zugehörigen Referenz passen. Vorher keine SODPUB-Vorschläge als Sollantworten verwenden.

Technische Nachweise stehen in der [Verifikation](../accident-corpus-verification.md). Zusammen mit K4 sind damit zwei Kandidaten vorbereitet; vier Beschaffungen, sämtliche unabhängigen Referenzen und die eigentliche Studie bleiben offen.
