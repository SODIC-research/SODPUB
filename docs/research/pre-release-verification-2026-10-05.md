# Technische Release-Vorprüfung vom 05.10.2026

Geprüft wird der aktuelle lokale Arbeitsstand mit Versionsangabe 1.143.0 und nachfolgenden Unreleased-Änderungen. Das bereits vorhandene Quellarchiv dieser Version bleibt historisch; es wurde weder ersetzt noch als aktuelles Archiv ausgegeben.

## Änderungen

- JSON-/HTML-Browserberichte und vorhandene Fehler-Traces werden von CI und Release auch nach fehlgeschlagenen Prüfungen aufbewahrt; Aufbewahrungsdauer 14 Tage.
- CI benötigt ausdrücklich nur lesenden Repository-Zugriff.
- Die lokale Quellpaketierung reserviert das Versionsverzeichnis exklusiv und verweigert vorhandene Verzeichnisse.
- Drei neue Tests prüfen Überschreibschutz, konkurrierende Reservierungen und ungültige Versionsangaben.

Am tatsächlich vorhandenen Release-Verzeichnis wurde ein erneuter Paketierungsaufruf geprüft: Er wurde erwartungsgemäß abgelehnt. SHA-256-Vergleiche vor und nach dem Aufruf bestätigten unveränderte Inhalte aller sechs Dateien, einschließlich ZIP, Prüfsumme und Manifest.

## Lokale Prüfergebnisse

Vollständiger Build aller vier Workspaces und Versionskonsistenzprüfung bestanden. Abschließende Core-/Skript-Suite: **1.170 bestanden, 0 fehlgeschlagen**. Browser-Gesamtlauf: **33 bestanden**, keine fehlgeschlagenen, übersprungenen oder instabilen Fälle. Dieser Browsernachweis stammt aus einem einzelnen vollständigen Lauf. JSON-Statistik und vorhandener HTML-Bericht wurden nach Abschluss überprüft.

Protokolle: `data/pre-release-build-2026-10-05.log`, `data/pre-release-core-final-2026-10-05.log`, `data/pre-release-browser-2026-10-05.log`; strukturierter Browserbericht: `data/browser-review-summary.json`.

Docker- und Live-Connector-Prüfungen sowie ein tatsächlicher GitHub-Workflow-Lauf sind nicht Teil dieses lokalen Nachweises. Es wurde keine neue Version veröffentlicht. Weitere empirische Erhebungen bleiben zurückgestellt. Siehe [CI- und Paketierungsverhalten](../architecture/ci-release-verification.md).
