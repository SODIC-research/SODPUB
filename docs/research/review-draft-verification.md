# Review-Entwürfe: technische Verifikation

Stand: **04.10.2026**. Geprüft wird die lokale Wiederherstellung offener CSV-Reviews, keine neue Studienauswertung und keine unabhängige Authentifizierung von Personen.

## Umsetzung

Der neue Frontend-Hook speichert Review-Entwürfe im Tab-Sitzungsspeicher. API-Adresse, Job-ID, Formatversion und vollständige Vorschläge begrenzen die Wiederverwendung. Gespeicherte Entscheidungen werden auf vollständige IDs sowie boolesche/null Entscheidungen und textuelle Zielwerte/Begründungen geprüft. Wiederherstellen verlangt eine ausdrückliche Aktion; beschädigte und veraltete Kopien blockieren die Bearbeitung bis zur Löschung. Nach Abschluss wird die lokale Kopie entfernt, und der vorhandene Serververlauf bleibt maßgeblich.

Speicherfehler werden sichtbar, ohne die aktuelle Bearbeitung aus dem Arbeitsspeicher zu entfernen. Die Warnung gilt auch bei fehlgeschlagener Bereinigung. Bei einem Fehler kann eine ältere lokale Kopie zurückbleiben. Metadaten- und Mapping-Entwürfe werden nicht mitgesichert. Details: [Bedienung und Grenzen](../architecture/review-draft-recovery.md).

## Browserfälle

- Wiederherstellung bearbeiteter Zielwerte, Begründungen und Einzelentscheidungen nach Reload; vor der ausdrücklichen Wiederherstellung bleibt das Absenden gesperrt und der Serverjob offen.
- Entfernen der lokalen Kopie nach erfolgreichem Absenden; erneutes Laden zeigt den gespeicherten Serververlauf.
- Zurückweisen und ausdrücklich bestätigte Löschung bei abweichenden Vorschlägen, ungültigem JSON und falschen Entscheidungstypen.
- Sichtbare Speicherfehler bei weiterhin bearbeitbaren Entscheidungen.
- Wechsel zwischen zwei Aufträgen ohne Übernahme fremder Entscheidungen; Rückkehr bietet den passenden Entwurf an.
- Vorhandene Review-, Retry-, Metadaten-, Mapping-, CKAN-Vorschau- und Dashboard-Regressionen.

Der erste Gesamtlauf bestand die neuen Wiederherstellungsfälle, scheiterte aber im bestehenden gemischten Review-Test: Hilfe-Overlay und eine während des Laufs aktualisierte Frontend-Quelle beeinflussten den Klickablauf. Die Upload-Testhilfe schließt den Assistenten nun ausdrücklich; der abschließende Lauf erfolgt ohne weitere Quelländerungen.

## Prüfstand

Frontend-Typprüfung, Produktionsbuild und Versionskonsistenzprüfung bestanden. Der Gesamtlauf unter `data/review-draft-browser-final.log` bestand 23 Fälle; der Auftragwechsel-Test wurde erneut durch das offene Hilfe-Overlay blockiert. Nach Ergänzung desselben ausdrücklichen Schließens in diesem Test bestand seine gezielte Wiederholung (`data/review-draft-isolation-retest.log`). Damit wurden alle 24 unterschiedlichen Browserfälle erfolgreich geprüft, verteilt auf Gesamtlauf und Wiederholung. Es wird kein vollständig grüner einzelner Gesamtlauf behauptet. Build-Protokoll: `data/review-draft-build.log`.

API, Core, Docker-Konfiguration und Studieninstrumente wurden in diesem Schritt nicht geändert. Es erfolgte keine Veröffentlichung und keine Live-Connector-Prüfung. Die zunächst abgebrochene automatische Freigabeprüfung wegen eines Nutzungslimits führte keine Browserprüfung aus; der spätere autorisierte Lauf konnte starten.
