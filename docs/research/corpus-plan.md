# Korpusplan für den empirischen Piloten

Stand: **2026-10-04**, Vorschlag zur fachlichen Prüfung. Sechs konkrete Kandidaten sind recherchiert, aber noch kein Studienkorpus eingefroren. Für **K2, K4 und K5** wurden Originaldaten und Quellenbelege gesichert und reproduzierbare Ausschnitte vorbereitet; siehe [DWD-Nachweise](corpus/K4-dwd-2024.md), [Unfallatlas-Nachweise](corpus/K5-unfallatlas-2024.md) und [Münster-Nachweise](corpus/K2-muenster-2024.md). Bei den übrigen drei Kandidaten stehen die Datendateien noch aus. Natürliche Fehler und unabhängige menschliche Urteile wurden nicht festgestellt bzw. erhoben. Katalogangaben allein belegen keine aktuelle Download-Verfügbarkeit. Die Kandidatenkennungen K1–K6 sind noch keine Zuweisung zu den Studienplätzen D1–D6.

Dieser Plan ergänzt den [empirischen Ablauf](empirical-evaluation.md), den [Bewertungsleitfaden](assessment-guide.md) und die [ausfüllbare Herkunftsvorlage](corpus-provenance.template.md). CKAN-Betrieb bleibt beim Maintainer; für Bedingung B muss vor Studienbeginn eine funktionsfähige Portalumgebung feststehen.

## Forschungsfragen und vorgeschlagene Zielgrößen

Die folgende Festlegung ist ein begründeter Vorschlag für den Analyseplan, keine nachträgliche Ergebnisentscheidung und keine bereits genehmigte Präregistrierung.

| Frage | Vorgeschlagene Auswertung |
|---|---|
| F1: Welche belegten Fehler werden mit A/B/C behoben, und welche vorher korrekten Werte werden beschädigt? | Primär: Reparatur-Recall pro Aufgabe über alle bewertbaren Kopfzeilen/Zellen. Immer gemeinsam mit Anzahl und Rate neu eingeführter Fehler sowie nicht auswertbaren Aufgaben berichten; kein nachträglicher Gesamtscore. |
| F2: Welcher Zeitaufwand und welche Abbrüche entstehen? | Sekundär: beobachtete Aufgabenzeit, Status und Abbruchgrund; erfolgreiche, abgebrochene und zeitbegrenzte Aufgaben getrennt darstellen. |
| F3: Sind die Metadaten fachlich zutreffend und die Bearbeitungen rekonstruierbar? | Sekundär/explorativ: einzelne M1–M8- und A1–A5-Urteile nach vorab festgelegter Rubrik, einschließlich fehlender Belege. |
| F4: Wie erleben die Teilnehmenden ihre Kontrolle über die Bearbeitung? | Explorativ: einzelne C1–C4-Antworten und offene Rückmeldungen; kein behaupteter validierter Summenindex. |

Reparaturpräzision ist ergänzend zu berichten: Der vorhandene Scorer zählt auch zulässige Änderungen an bereits korrekten Werten im Nenner der Präzision, ohne sie als Fehler zu zählen. Die Kennzahl bedeutet deshalb nicht einfach „Anteil richtiger Änderungen“. Datensätze ohne belegte Defekte bleiben im Korpus; ihr Recall ist undefiniert (`null`), nicht 0 oder 1. Sind alle Quellen fehlerfrei, kann dieser natürliche Korpus F1 hinsichtlich Reparaturleistung nicht beantworten. Das wäre ein Befund der Vorbereitung, kein Anlass zur ergebnisabhängigen Auswahl. Ein zusätzliches Experiment mit eingesäten Fehlern braucht einen eigenen, vorher festgelegten Plan und eine getrennte Auswertung.

Sechs Personen und sechs Aufgaben dienen hier einer deskriptiven Pilotierung. Es wird weder ausreichende Teststärke noch Repräsentativität behauptet. In der bestehenden Zuteilung steht ein Datensatz für alle Personen an derselben Aufgabenposition; Datensatz und Position sind daher gekoppelt. Die Berichte trennen Ansichten, identifizieren aber keinen eigenständigen Reihenfolgeeffekt. Vor einer konfirmatorischen Studie muss das Design überprüft werden.

## Kandidaten und Beleglage

### K1 — Bevölkerung Dresden, Stichtag 31.12.2024

Quelle: Stadt Dresden, „Einwohner (MD_3.2e) 2024 – 31.12.“, über [GovData](https://data.gov.de/suche/daten/einwohner-md_3-2e-2024-31-12-od_bevolkerung-ab-stadttteil-hauptwohner-geschlecht-familienstand44741?ids=33f94a2e-290d-40b5-acfe-d0edc1542023). Der Katalog nennt eine CSV mit Daten zu Stadtteilen, Geschlecht und Familienstand sowie **Datenlizenz Deutschland – Namensnennung 2.0** für diese Ressource.

Eignung: räumliche und kategoriale Bezeichnungen mit Bestandszahlen. Vorgesehener Ausschnitt: ein Stichtag, Gebiet und bis zu fünf fachlich zusammengehörende Merkmale. Vor Aufnahme: tatsächliches Tabellenlayout, Aggregationsebenen, Geheimhaltungszeichen, vollständige Quellenangabe und CSV-Lizenzbeleg sichern. Zahlen von Gesamträumen und Untergruppen dürfen nicht als unabhängige Beobachtungen interpretiert werden.

**Stand:** Herkunft und CSV-Lizenz im Katalog belegt; Datei, Wörterbuch und konkrete Spaltenauswahl offen.

### K2 — Bevölkerung der Münsteraner Kommunalwahlbezirke 2025

Quelle: Stadt Münster, [offizieller Katalogeintrag](https://www.govdata.de/suche/daten/bevolkerungsdaten-auf-ebene-der-kommunalwahlbezirke-2025?ids=8f4dcded-c579-48f8-b8fe-edf456ce8f76). Die gesicherte CSV verwendet `ZEIT`, `RAUM`, `MERKMAL`, `WERT`; sie bezieht sich auf den **31.12.2024**, trotz der Jahreszahl 2025 im Titel. Für die CSV ist **Datenlizenz Deutschland – Namensnennung 2.0** angegeben.

Eignung: lange Merkmalsstruktur als Kontrast zu K1; Zeit-, Raum- und Merkmalsbezug müssen erhalten bleiben. Vorgeschlagene Felder: alle vier. Wohnberechtigte Bevölkerung darf nicht als Zahl der Wahlberechtigten beschrieben werden. Vor Aufnahme: Kategorien, Gebietsschlüssel, Mehrfachzählungen und identifizierende Merkmalskombination prüfen.

**Stand:** Originaldatei, Felddefinitionen und ressourcenspezifische Lizenz gesichert; veröffentlichte MD5 stimmt überein. 20 von 627 Zeilen mit allen vier Feldern reproduzierbar ausgewählt, getrennte leere Bewertungsbögen erstellt. Unabhängige Bewertungen fehlen. Die Ressourcenbeschreibung nennt widersprüchlich „Wanderungsbewegungen“; siehe [K2-Nachweis](corpus/K2-muenster-2024.md). Die zweite Bevölkerungsquelle erweitert die Strukturabdeckung, nicht die Zahl unabhängiger Domänen.

### K3 — Digitales Baumkataster Münster

Quelle: Stadt Münster, [CSV-Ressource](https://opendata.stadt-muenster.de/dataset/digitales-baumkataster-m%C3%BCnster/resource/53c9f6f3-ca4b-4418-b551-52d0e6b1b020) und [GovData-Eintrag](https://www.govdata.de/suche/daten/digitales-baumkataster-munster?ids=a1eaf745-6bae-4374-b778-8f1873c7bd8e&ids=a563b9ee-8564-471e-8c6e-449706fbc69f&ids=d0ee252a-1f0d-49b4-ad6e-61c44ee486cd). Die Ressourcenbeschreibung nennt Geokoordinate, Straßenschlüssel und lateinische Baumgruppenbezeichnung. Das Kataster hat räumlich unterschiedliche Erhebungsstände und ist nicht überall vollständig.

Eignung: Schlüssel, Fachbegriffe und Geometrie. Alle drei Felder vorsehen; Koordinatensystem und Achsenfolge aus dem Quelldokument übernehmen, nicht erraten. Aktualisierungsdatum des Portals und Erhebungsdatum getrennt halten.

**Stand:** CSV beschrieben; beim geprüften Katalogauszug war die Namensnennung-2.0-Lizenz anderen Ressourcen zugeordnet. **CSV-Lizenzumfang offen**, außerdem Download, räumlicher Stand und Geometriekodierung. Erst nach belegter Nutzbarkeit aufnehmen.

### K4 — Tägliche historische Stationsbeobachtungen des DWD

Quelle: [DWD-Archiv KL](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/), [Datensatzbeschreibung v24.3](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/BESCHREIBUNG_obsgermany-climate-daily-kl_de.pdf) und [CDC-Nutzungsbedingungen](https://opendata.dwd.de/climate_environment/CDC/Nutzungsbedingungen_German.pdf). Die aktuelle Dokumentation nennt **CC BY 4.0**. Historische Stations-ZIPs enthalten Beobachtungstabellen und Stations-/Parameterdokumentation; auch historische Reihen erhalten neue Versionen.

Zeitraum: 2024, eine Station. Aus der gesicherten Stationsliste wurde die numerisch kleinste Stations-ID mit dokumentierter Abdeckung des ganzen Jahres gewählt: **00011 Donaueschingen (Landeplatz)**. Keine Auswahl nach Fehlern oder SODPUB-Ergebnis. Fehlende einzelne Messwerte sind kein Ausschluss. Planänderung vom 02.10.2026 vor Stichprobenziehung: Die ursprünglich vorgeschlagenen `QN_4`, `RSK`, `TMK`, `UPM` werden durch die an dieser Station dokumentierten Windfelder `QN_3`, `FX`, `FM` ersetzt; `STATIONS_ID` und `MESS_DATUM` bleiben. Referenzdatum, Qualitätscodes und Einheiten sind anhand der mitgelieferten Metadaten zu bewerten.

**Stand:** ZIP, Stationsliste, Verzeichnisstand, Format-/Lizenzdokumentation und 13 extrahierte Dateien lokal mit Prüfsummen gesichert. 20 aus 366 Jahreszeilen deterministisch ausgewählt; fünf fachliche Felder plus Studien-ID. Originalfeldwerte und Header unverändert erhalten. Leere getrennte Bewertungsbögen erzeugt; fachliche Freigabe und unabhängige Referenzen fehlen noch. Einzelheiten und datierte Änderungsbegründung: [K4-Nachweis](corpus/K4-dwd-2024.md).

### K5 — Unfallatlas, Unfallorte 2024

Quelle: Statistische Ämter des Bundes und der Länder, [amtlicher Eintrag im hessischen Open-Data-Portal](https://opendata.hessen.de/dataset/unfallatlas). Für „Unfallorte 2024 CSV-Format (ZIP)“ weist der Katalog **Datenlizenz Deutschland – Namensnennung 2.0** aus.

Eignung: kodierte Verkehrsmerkmale, Zeitkategorien und räumlicher Bezug. Ausschnitt: 2024, Sachsen; Codebuch bestätigt `ULAND = 14`, ergänzt um `UJAHR = 2024`. Die sechs vorgesehenen Rollen werden als `ULAND`, `UMONAT`, `USTUNDE`, `UWOCHENTAG`, `UKATEGORIE`, `UART` übernommen. Das Angebot betrifft Unfälle mit Personenschaden. Aus Monat, Stunde oder Wochentag darf kein vermeintlich exaktes Unfalldatum erfunden werden.

**Stand:** Katalog mit CSV-spezifischer Lizenz, ZIP, deutsches Codebuch und Lizenztext lokal gesichert; extrahierte CSV und `schema.ini` gegen das ZIP geprüft. Aus 12.847 passenden Originalzeilen wurden 20 deterministisch gewählt; sechs Originalfelder plus Studien-ID, Werte einschließlich führender Nullen unverändert. Getrennte leere Bewertungsbögen liegen vor; Referenzen und Freigabe fehlen noch. Siehe [K5-Nachweis](corpus/K5-unfallatlas-2024.md). Das bereits vorhandene `examples/datasets/accidents-sample.csv` bleibt getrenntes Entwicklungs-/Übungsmaterial.

### K6 — Haushaltsplan Münster 2025

Quelle: Stadt Münster, [Katalogeintrag](https://data.gov.de/suche/daten/haushaltsplan-2025-der-stadt-munster?ids=32ad1cf1-90f1-4ea8-8320-241d63fa213a&ids=c8241d4b-7bbd-45ab-9cac-c50bd47b6599&ids=c9be64b5-e56f-449706fbc69f) und [städtische Haushaltsseite](https://www.stadt-muenster.de/finanzen/muensters-haushalt/der-haushaltsplan). Die CSV-Beschreibung nennt Produktbereich, Produktgruppe, Geschäftsjahr sowie Erträge und Aufwendungen in EUR für Planjahre 2025–2028.

Eignung: Hierarchien, Jahresangaben und Geldbeträge. Vorgeschlagene Auswahl: Produktbereich, Produktgruppe, Geschäftsjahr und bis zu drei zusammengehörende Betragsfelder. Planwerte sind keine Ist-Ausgaben; Vorzeichen nicht ohne Buchungsdefinition ändern.

**Stand:** CSV beschrieben. Die geprüften Lizenzangaben bezogen sich auf PDF-Ressourcen; **die CSV-Lizenz ist noch zu belegen**. Zusätzlich müssen tatsächliche Spalten, Einheit und Tabellen-/Summenebenen geprüft werden.

## Auswahlregeln vor der ersten SODPUB-Ausführung

1. Pro Kandidat Originaldatei, Dokumentation und ressourcenspezifischen Lizenznachweis sichern. URL, Abrufzeit und SHA-256 festhalten. Kataloglizenz und Dateilizenz bei Abweichungen klären. Ein fehlender Beleg bleibt ein offener Punkt.
2. Aufnahme nur mit fachlich interpretierbarer Tabelle, dokumentierter Weiterverwendung und überprüfbarer Herkunft. Keine personenbezogenen Freitextdaten ergänzen. Quellen ohne ausreichendes Wörterbuch zunächst zurückstellen; Ungewissheit einzelner Zellen bleibt später `ambiguous`.
3. Fachlichen Ausschnitt und Spalten anhand der obigen Funktionen festlegen, bevor SODPUB ausgeführt wird. Maximal sechs fachliche Spalten plus eine reine Zuordnungs-ID. Benötigt die Interpretation zusätzliche Felder, den Ausschnitt vorab ändern und begründen, statt bedeutungsrelevanten Kontext zu entfernen.
4. Für diesen kleinen Piloten werden **20 Datensätze/Zeilen pro Quelle** vorgeschlagen. Bei weniger geeigneten Zeilen alle verwenden und die Abweichung vermerken. Diese Zahl begrenzt Bewertungsaufwand; sie ist keine statistische Fallzahlbegründung. Maximal 147 Ziele pro Datei beziehungsweise 1.764 Einzelurteile bei sechs Dateien und zwei Personen, zuzüglich Metadaten und Konfliktklärung.
5. Reproduzierbar auswählen: Seed `sodpub-corpus-pilot-v1` vorab festhalten; für jede geeignete ursprüngliche Datenzeile (1-basiert, ohne Kopfzeile) SHA-256 über UTF-8 `JSON.stringify([seed, originalFileSha256, rowNumber])` berechnen. Nach Hex-Hash aufsteigend sortieren, Gleichstände nach Zeilennummer; die ersten 20 nehmen. Anschließend ursprüngliche Zeilenreihenfolge wiederherstellen. Originalzeilennummern und Auswahlskript mit Version/Hash sichern. Für K2, K4 und K5 ist dieses Verfahren in den Offline-Samplern für [DWD](../../scripts/prepareDwdCorpus.mjs), [Unfallatlas](../../scripts/prepareAccidentCorpus.mjs) und [Münster](../../scripts/prepareMuensterCorpus.mjs) implementiert und ausgeführt; `originalFileSha256` bezeichnet die vollständige Originaltabelle (bei K4/K5 aus dem ZIP). Für die übrigen Kandidaten steht die Umsetzung noch aus.
6. Vor der Bewertung UTF-8-CSV mit unveränderten fachlichen Werten erzeugen. Sämtliche Filter, Extraktionen, Spaltenauswahlen und Kodierungsschritte dokumentieren. Eine zusätzliche eindeutige `study_row_id` aus dem Quellzeilenbezug darf eingefügt werden; die Zuordnungstabelle erhalten. Keine Headerbereinigung, Wertkorrektur oder stilles Trimmen als „Vorbereitung“.
7. Zwei Personen bewerten unabhängig den vollständigen Ausschnitt. Quellen ohne Defekte und unentscheidbare Werte behalten. Erst nach dokumentierter Klärung die Referenzen und den gesamten Studienplan einfrieren.

Für K3/K6 gilt eine vorab dokumentierte Ersatzentscheidung, falls Lizenz, Download oder Interpretation nicht gesichert werden können. Ersatz muss dieselbe fachliche Funktion möglichst gut abdecken und vor der Ergebnisbetrachtung begründet werden; keine spontane Auswahl „schlechterer“ Daten. Drei Münsteraner Quellen und zwei Bevölkerungsquellen begrenzen die externe Validität. Die Eignung dieses Kompromisses muss vor der endgültigen Auswahl geprüft werden.

## Übung und nächster Abschlussstand

Die synthetischen Dateien unter `examples/research/` sind ausschließlich für technische Proben und die Einweisung gedacht; ihre bekannte Referenz darf dabei gezeigt werden. Hauptstudienquellen und erwartete Antworten bleiben von der Übung getrennt. Keine Trainings-/Probenbeobachtung in die 36 Hauptaufgaben übernehmen.

Als Nächstes sind die übrigen vier Quellenstände zu sichern und offene Lizenzumfänge zu klären. Für K2, K4 und K5 können zwei fachkundige Personen bereits getrennte [Bewertungen](assessment-guide.md) an den gesicherten Ausschnitten durchführen. Erst vollständige unabhängige Referenzen, Werkzeuge/Anweisungen und ein erfolgreicher Probedurchlauf erlauben den Studien-Freeze. Vorbereitete Dateien allein belegen keine durchgeführte Studie.
