# CSV-Trennzeichen pro Auftrag

Beim Upload bietet die deutsche und englische Workbench **Automatisch erkennen**, Semikolon, Komma, Tabulator und Pipe an. Bei mehrdeutigen Dateien das aus der Quelle bekannte Zeichen auswählen. Die Wahl verändert keine Originalbytes und ersetzt keine fachliche Kontrolle: Auch ein falsches Zeichen kann eine formal gültige Tabelle ergeben.

Die Auswahl gilt für den gesamten Auftrag und kann nach der Analyse nicht gewechselt werden. Für eine andere Interpretation einen neuen Auftrag hochladen. UTF-8, Kopfzeile und konsistente Datensatzbreiten bleiben erforderlich; Quotes und mehrzeilige Felder behandelt der bestehende CSV-Parser.

## API und Core

`POST /api/jobs` akzeptiert das optionale Multipart-Feld `delimiter`: `auto`, `;`, `,`, ein tatsächliches Tabulatorzeichen oder `|`. Fehlendes Feld bedeutet automatische Erkennung. Andere Werte, einschließlich mehrerer Werte als Array, werden mit HTTP 422 abgewiesen.

`parseCsvBuffer(bytes, { delimiter: "," })`, `parseCsvFile(file, { delimiter: "," })` und `runInitialPipeline({ …, delimiter: "," })` unterstützen dieselbe explizite Vorgabe. Ohne Vorgabe bleibt automatische Erkennung aktiv. Der bestehende einfache CLI-Aufruf und die Stapelverarbeitung verwenden weiterhin automatische Erkennung; ein neues CLI-Flag wurde nicht eingeführt.

## Nachvollziehbarkeit und erneutes Einlesen

- `provenance/csv-dialect.json` hält Version, tatsächliches Trennzeichen, Auswahlmodus und UTF-8 fest. Das gilt auch für automatisch erkannte Dateien.
- Das API-Jobmanifest enthält `csvDelimiter`; der Audit-Eintrag nach der Analyse enthält Zeichen und Auswahlmodus.
- Vorprüfung des Reviews, Review-Abschluss und Ausgabe verwenden das festgelegte Zeichen. Der Abschluss liest den gespeicherten Nachweis und weist widersprüchliche neue Vorgaben zurück.
- CSVW enthält das Zeichen unter `dialect.delimiter`. Der semantische Spalteneditor liest die verbesserte CSV anhand dieser Metadaten, statt erneut zu raten.
- Die vorhandene Paketierung nimmt den Dialektnachweis in die erzeugten Artefakte auf. Historische Ausgaben werden nicht nachträglich verändert.

Bei alten Aufträgen ohne gespeicherten Dialektnachweis bleibt die bisherige automatische Erkennung erhalten. Ein vorhandener, ungültiger Nachweis wird nicht stillschweigend ignoriert. Die Auswahl betrifft Trennzeichen; andere Encodings, variable Quote-Zeichen oder Dateien ohne Kopfzeile sind dadurch nicht unterstützt.
