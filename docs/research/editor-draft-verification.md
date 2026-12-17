# Metadaten- und Mapping-Wiederherstellung: Prüfung

Stand: **04.10.2026**. Dieser Schritt erweitert ausschließlich das Frontend. API-Konfliktprüfungen, Publikationsfreigaben und Studieninstrumente bleiben unverändert.

## Geprüftes Verhalten

Die beiden Editoren speichern getrennte tablokale Kopien mit exakter Bindung an die jeweilige Serverrevision. Wiederherstellen setzt Eingaben und Notizen zurück in den Editor, setzt aber die Bestätigung zurück. Es erfolgt kein POST durch die Wiederherstellung. Erst die übliche ausdrückliche Speicheraktion ändert den Serverstand und entfernt die lokale Kopie.

Der gemeinsame Speicher-Hook prüft Versionsformat und Revision; die Editoren prüfen ihre jeweiligen Nutzdaten. Metadaten benötigen alle bekannten Felder als Strings. Mapping-Kopien müssen alle aktuellen Spalten genau einmal enthalten und dürfen nur dort zulässige Begriffe annehmen. Nicht passende Kopien werden gesperrt und können ausdrücklich gelöscht werden. Die vorhandenen gegenseitigen Bearbeitungssperren bleiben wirksam.

## Browserfälle

Für beide Editoren: Wiederherstellung ohne übernommene Bestätigung, unveränderter Serverstand vor dem Absenden, Bereinigung nach erfolgreichem Speichern, Ablehnung nach einer tatsächlichen serverseitigen Metadatenänderung, Ablehnung beschädigten JSONs und explizite Löschung. Zusätzliche Fälle prüfen falsche Feldtypen beziehungsweise unbekannte Mapping-Begriffe. Ein simulierter Speicherplatzfehler prüft sichtbare Fehlermeldung bei weiterhin bearbeitbaren Eingaben.

Die bestehende Browser-Suite deckt weiterhin Review-Wiederherstellung, Retry, CSV-Dialekte, Metadatenprüfung, Mapping-Konflikte, CKAN-Vorschau und das Service-Dashboard ab. Der erste Metadaten-Wiederherstellungsfall scheiterte beim Aufruf von `page.goto` an Chromiums `ERR_NO_BUFFER_SPACE`, bevor die Funktion geprüft wurde; dieser Fall bestand die gezielte Wiederholung.

## Nachweise

Frontend-Typprüfung, Produktionsbuild und Versionskonsistenzprüfung bestanden. Der Browser-Gesamtlauf bestand 30 Fälle; ein Fall scheiterte vor dem Seitenaufbau am beschriebenen Chromium-Ressourcenfehler (`data/editor-draft-browser-tests.log`). Die gezielte Suite mit allen neun Editor-Fällen, einschließlich Wiederholung und zwei zusätzlichen Prüfungen ungültiger Werte, bestand vollständig (`data/editor-draft-browser-retest.log`). Damit wurden 33 unterschiedliche Browserfälle erfolgreich geprüft, verteilt auf Gesamtlauf und gezielte Suite. Abschließendes Build-Protokoll: `data/editor-draft-build-final.log`.

Details und Grenzen stehen in der [Bedienungsdokumentation](../architecture/editor-draft-recovery.md). Es wurde kein Docker-/Live-Connector-Test, keine neue Studie und keine Veröffentlichung durchgeführt.
