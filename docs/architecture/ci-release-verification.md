# CI- und Release-Prüfnachweise

Beide GitHub-Workflows führen die vorhandenen Build-, Core-, Profil-, Metadaten-, Service-, API-, Browser-, Docker- und Demo-Prüfungen aus. Version 1.145.0 umfasst zusätzlich isolierte API-Absturz-, Wiederherstellungs- und Steuerungstests. CI und Release verwenden lesenden Repository-Zugriff. Änderungen an den Workflow-Dateien allein belegen noch keinen erfolgreichen GitHub-Lauf.

## Browserberichte

Playwright erzeugt zusätzlich zur Konsolenausgabe:

- `data/browser-review-summary.json`: maschinenlesbare Ergebnisse einschließlich erfolgreicher und fehlgeschlagener Fälle.
- `data/browser-review-report/`: HTML-Bericht; er wird beim Testlauf nicht automatisch geöffnet.
- `data/browser-review-results/`: Fehlerkontext, Screenshots und Traces für fehlgeschlagene Fälle gemäß bestehender Playwright-Konfiguration.

CI lädt diese Dateien als `browser-verification`, der Release-Workflow als `release-browser-verification` hoch. Der Upload wird auch nach einem Testfehler versucht. Hat der Browserlauf noch nicht begonnen, sind fehlende Dateien zulässig. Die Aufbewahrung beträgt 14 Tage; diese Ablage ersetzt kein dauerhaftes Forschungs- oder Release-Archiv.

Die Browsertests verwenden isolierte lokale Server und synthetische Daten. Der lokale Berichtspfad gilt jeweils für den letzten Lauf; vor einer gezielten Wiederholung können Berichte bei Bedarf separat gesichert werden. JSON-Statistik und Konsolenausgabe unterscheiden einen sauberen Gesamtlauf von einem Lauf mit anschließend erfolgreichen Wiederholungen.

## Wiederherstellungsberichte

Nach den Service-Prüfungen führen beide Workflow-Definitionen `node --test scripts/testExecutionRecovery.mjs` aus. `SODPUB_RECOVERY_TEST_OUTPUT_DIR` verweist dabei auf `data/recovery-verification/`. Der Bericht enthält die vollständige Fallzahl, Ergebnisse, Laufzeiten und bestätigte Bereinigung jedes eigenen Testprozesses/-verzeichnisses. Ein Wiederherstellungsfehler beendet den Test mit Fehlerstatus. CI behält ihn als `recovery-verification`, der Release-Workflow als `release-recovery-verification`; beide Uploads werden auch nach einem Testfehler versucht und behalten die Artefakte 14 Tage.

Die [lokale Verifikation](../research/execution-recovery-verification-2026-10-21.md) beschreibt neun unter Windows und Linux geprüfte Szenarien und ihre Grenzen. Die Tests und Workflow-Ergänzungen sind im finalen 1.145.0-Quellpaket enthalten. Der frühere Kandidat bleibt mit seinen ursprünglichen Prüfnachweisen separat erhalten; siehe [Finalisierung](../research/release-finalization-1.145.0-2026-10-21.md).

## Lokale Quellarchive

`npm run release:source` reserviert `data/releases/<version>/` exklusiv. Existiert dieses Verzeichnis bereits, bricht der Befehl ab, ohne dessen Dateien zu ersetzen. Zwei gleichzeitige Aufrufe können nicht dasselbe Versionsverzeichnis übernehmen. Versionsangaben müssen dem Schema `major.minor.patch` entsprechen.

Für einen neuen veröffentlichten Quellstand zuerst die Projektversion konsistent aktualisieren und die Release-Prüfungen durchführen. Ein fehlgeschlagener Paketierungslauf kann ein reserviertes, unvollständiges Verzeichnis hinterlassen. Dieses vor einem erneuten Versuch prüfen und bewusst separat archivieren; es gibt keinen automatischen Überschreibmodus. Bestehende Nachweise werden nicht als Nebenwirkung einer erneuten Paketierung gelöscht.

Der GitHub-Release-Workflow ruft dasselbe gefilterte Paketierungsskript auf dem ausgecheckten Stand auf und behält die Git-Commit-Kennung separat. Der lokale Lauf erstellt den Arbeitsverzeichnis-Snapshot mit Dateimanifest. Keiner der beiden Befehle wird durch die hier beschriebenen Änderungen automatisch ausgelöst oder als öffentliche Veröffentlichung ausgegeben.
