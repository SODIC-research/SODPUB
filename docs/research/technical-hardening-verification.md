# Technische Absicherung des lokalen Tools

Stand: **04.10.2026**. Auf Wunsch des Maintainers hat technische Fertigstellung Vorrang; die eigentliche empirische Studie und weitere Quellenbeschaffung sind zurückgestellt.

## CSV-Import

Die bisherige Trennzeichenbewertung addierte Spaltenzahl und Strukturkonsistenz. Eine sehr breite, inkonsistente Interpretation konnte dadurch eine konsistente Tabelle verdrängen. Die Bewertung vergleicht jetzt getrennt: parsebare Kandidaten, Mehrspaltigkeit, Übereinstimmung der logischen Datensatzbreiten und erst danach Spaltenzahl. Die Reihenfolge der unterstützten Zeichen entscheidet verbleibende Gleichstände.

Fünf zusätzliche Regressionstests decken Semikolon, Komma, Tab und Pipe mit vielen konkurrierenden Zeichen sowie weiterhin abgelehnte inkonsistente Zeilen ab. Die Erkennung bleibt eine Heuristik über höchstens 50 logische Datensätze; die anschließende Breitenprüfung erfasst die gesamte Datei. Diese Erkennung allein löst mehrdeutige Interpretationen nicht auf. Die anschließend implementierte explizite Auswahl ist im Nachtrag unten beschrieben. Historische Ausgaben und eingefrorene Korpusausschnitte werden nicht verändert.

## Ungespeicherte Bearbeitungen

Offene Review-Entscheidungen und Änderungen an Publikationsmetadaten oder semantischen Zuordnungen aktivieren den Browser-Verlassensschutz. Datensatzwechsel und neue Uploads erfordern bei offenen Änderungen eine Verwerfungsbestätigung. Abbrechen erhält die Bearbeitung. Ein Wechsel im laufenden Upload/Review ist deaktiviert; erfolgreiche Speichervorgänge entfernen den jeweiligen Änderungsstatus. Moduswechsel erhalten weiterhin die vorhandenen Entwürfe.

Browser bestimmen die Darstellung der Verlassenswarnung. Sie ersetzt weder Entwurfsspeicherung noch Wiederherstellung nach Browserabsturz oder bestätigtem Verwerfen. Eine serverseitige Änderung in einer zweiten Sitzung ist nicht durch diesen Navigationsschutz gelöst.

## Artefaktzugriff

Die beiden älteren Routen `artifact?path=…` und `artifact/*` verglichen bisher lediglich Zeichenkettenpräfixe. Sie verwenden jetzt eine gemeinsame Prüfung relativer Pfade, echter Verzeichnisgrenzen und aufgelöster Dateisystempfade. Reguläre Dateien innerhalb des Job-Verzeichnisses bleiben erreichbar; fehlende Dateien liefern eine generische JSON-404, unzulässige Pfade eine JSON-400. Asynchrone Dateifehler werden behandelt, statt Dateisystempfade über Express-Standardfehler auszugeben.

Auch der bestehende Resolver für `artifacts/file` und Download-IDs prüft aufgelöste symbolische Links bzw. Windows-Junctions und reguläre Dateien. Die ausdrücklich vorgesehene Paket-ZIP-Ausnahme bleibt erhalten. Diese Prüfung ersetzt keine Betriebssystemrechte: Das Datenverzeichnis muss weiterhin gegen fremde Schreibzugriffe geschützt sein.

Die API-Integration enthält elf zusätzliche Prüfungen: erlaubte und fehlende Dateien, echte benachbarte Verzeichnisse mit gleichem Namenspräfix, beide Pfadseparatoren sowie Junction-/Symlink-Ausbrüche über drei Routen. Das temporäre Testverzeichnis wird vor rekursivem Aufräumen auf erwarteten Elternpfad und Präfix geprüft. CI führt die API-Integration nun ebenfalls aus; CI und Release-Workflow bewahren deren Berichte auf. Es wurde kein GitHub-Workflow gestartet und keine Veröffentlichung vorgenommen.

## Prüfnachweise

- `npm.cmd test`: **1.165 bestanden**, keine Fehler.
- `npm.cmd run check`: Typprüfung aller vier Workspaces erfolgreich.
- `npm.cmd run build`: vollständiger lokaler Build erfolgreich; API nach der Resolveränderung erneut gebaut.
- API-Integration: **37 Prüfungen bestanden**, einschließlich Dateipfad- und Junction-Prüfungen. Bericht unter `data/technical-api-integration/api-integration-test-report.json`.
- `npm.cmd run release:check`: Version 1.143.0, Workspace-, Lizenz- und Dokumentationsangaben konsistent. Keine neue Release-Version erzeugt.

Abschließende Browser-Gesamtsuite: **17 bestanden, 0 fehlgeschlagen** (`data/technical-browser-final.log`). Der erste neue Navigationstest hatte einen reinen Textvergleichsfehler (DOM-Text gegenüber visuellen Zeilenumbrüchen); die korrigierte Einzelwiederholung bestand. Metadaten- und Mappingtests prüfen zusätzlich das Aktivieren und Aufheben des Verlassensschutzes.

Lokale Protokolle liegen unter `data/technical-*.log` sowie `data/csv-detection-tests.log`. Vite konnte innerhalb der Dateisystem-Sandbox ein übergeordnetes Verzeichnis nicht lesen; Browserprüfungen und vollständiger Build liefen anschließend außerhalb dieser Beschränkung mit isolierten lokalen Testdaten. Docker- und Live-Connector-Prüfungen wurden für diese Änderungen nicht wiederholt.

## Nachtrag: explizite CSV-Auswahl

Ebenfalls am 04.10.2026 wurde die [Trennzeichenauswahl](../architecture/csv-dialect-selection.md) durch Upload, API, Core, Review, Ausgabe und semantischen Spalteneditor implementiert. Automatische und explizite Auswahl werden im neuen Dialektnachweis unterschieden. Alte Aufträge ohne Nachweis bleiben kompatibel. README und generierter OpenAPI-Vertrag sind aktualisiert.

Zwei zusätzliche Core-Tests prüfen mehrdeutige Eingaben, ungültige Vorgaben, weiterhin wirksame Encoding-/Breitenprüfungen sowie einen vollständigen Review-Abschluss mit Wiederherstellung des gespeicherten Zeichens und Ablehnung widersprüchlicher Vorgaben. Der neue Browsertest prüft expliziten Komma-Upload, Ablehnung sämtlicher Vorschläge, CSVW, Dialektnachweis, Mapping nach Neuladen und HTTP 422 für ein ungültiges Zeichen.

- Core-Gesamtsuite: **1.167 bestanden** (`data/csv-dialect-core-tests-final.log`).
- Browser-Gesamtsuite: **18 bestanden** (`data/csv-dialect-browser-tests.log`). Der Upload-Selektor erhielt dabei eine explizite zugängliche Beschriftung, getrennt vom Hilfetext.
- Bestehende API-Integration: **37 bestanden** (`data/csv-dialect-api-integration/`).
- Vollständiger Build sowie abschließende Core-/API- und Frontend-Builds erfolgreich; sechs OpenAPI-Tests und Versionskonsistenzprüfung bestanden.

Die empirische Studie und weitere Quellenbeschaffung bleiben zurückgestellt. Wiederherstellbare UI-Entwürfe, ein CLI-Dialektflag und weitere CSV-Dialektparameter sind nicht Teil dieses Ausbaus.
