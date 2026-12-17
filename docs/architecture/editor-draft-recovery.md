# Metadaten- und Mapping-Entwürfe wiederherstellen

Für die ausdrückliche Wiederverwendung in einem anderen Job gibt es separate [Metadaten- und Mapping-Vorlagen](authoring-templates.md). Sie übernehmen nur ausgewählte neue Editor-Eingaben nach erneuter Zielstandsprüfung und verlangen anschließend normale Prüfung, Begründung und Speicherung. Die folgenden Wiederherstellungskopien bleiben an denselben Job und dessen exakte Revision gebunden.

Eine zusätzliche [Serverablage mit ausdrücklichem Speichern und Übernehmen](server-workbench-drafts.md) ergänzt diese lokale Hilfe. Serverkopien sind an Konto beziehungsweise gemeinsamen Installationszugang und aktuellen Datenstand gebunden. Das Übernehmen ersetzt nach Bestätigung die Editor-Eingaben und aktualisiert deren Tab-Kopie; es wendet die Änderungen noch nicht auf den Datensatz an. Veraltete Kopien bleiben als JSON herunterladbar. Die folgende Beschreibung gilt für den automatisch gesicherten Tab-Speicher.

Publikationsmetadaten und semantische Spaltenzuordnungen besitzen getrennte lokale Entwurfskopien im Sitzungsspeicher des Browser-Tabs. Sie ergänzen die [CSV-Review-Wiederherstellung](review-draft-recovery.md).

Gesichert werden die offenen Feldwerte beziehungsweise Zuordnungsentscheidungen sowie der eingegebene Bearbeitername und die Begründung. Die Bestätigungsfelder werden nicht als Freigabe gespeichert. Beim Wiederherstellen sind sie wieder abgewählt. Ein wiederhergestellter Entwurf wird weder abgesendet noch offiziell validiert oder veröffentlicht.

## Verwendung

Unter **JSON-Entwurf wiederaufnehmen** können zuvor heruntergeladene passende Server-/Editor-Entwürfe eingelesen werden. Auftrag, Editortyp, aktuelle Serverrevision und Feld-/Spaltenstruktur werden vor einer ausdrücklich bestätigten Übernahme geprüft. Diese Dateiwiederherstellung aktualisiert Editor und Tab-Kopie, speichert aber keine Serverkopie und wendet keine Änderung auf den Datensatz an.

Nach dem Neuladen oder Zurückwechseln zum Auftrag bietet der jeweilige Editor **Lokalen Entwurf wiederherstellen** an. Vor der Entscheidung bleiben dessen Eingaben gesperrt. **Lokalen Entwurf löschen und zurücksetzen** entfernt nach Rückfrage die Kopie und setzt auf den geladenen Serverstand zurück. Erfolgreiches Speichern entfernt die lokale Kopie. Der vorhandene Mapping-Befehl zum Verwerfen und Neuladen entfernt sie ebenfalls.

Der übliche Schutz zwischen den Editoren bleibt bestehen: Offene Metadatenänderungen blockieren das Speichern von Zuordnungen; offene Zuordnungen blockieren den Metadateneditor. Diese Regeln gelten auch bei wiederhergestellten Änderungen. Zunächst einen Bereich speichern oder zurücksetzen, bevor im anderen weitergearbeitet wird.

## Schutz vor veralteten Daten

Der Speicherschlüssel enthält Editortyp und vollständige Job-API-Adresse. Der Inhalt ist zusätzlich an den exakten Server-Versionsstand gebunden: `draftRevision` bei Metadaten, die bestehende Mapping-Revision bei Spaltenzuordnungen. Eine Versionsänderung führt zur Ablehnung der alten Kopie, nicht zu einem automatischen Zusammenführen. Die bestehenden API-Konfliktprüfungen bleiben beim Absenden wirksam.

Metadatenkopien müssen sämtliche bekannten Felder als Strings enthalten. Mapping-Kopien müssen jede aktuelle Spalte genau einmal abdecken; angenommene Begriffe müssen für die betreffende Spalte zulässig sein. Beschädigte oder unpassende Kopien lassen sich nur löschen, nicht übernehmen. Das Löschen verändert keine bereits gespeicherten Daten.

## Grenzen

Im persönlichen Modus enthält auch der lokale Speicherschlüssel die stabile Konto-ID. Kontowechsel bieten die Kopie des anderen Kontos nicht automatisch an; dieser Namensraum ist keine Verschlüsselung des Browserspeichers.

Dies ist eine lokale Wiederherstellungshilfe im selben Browser-Tab, kein Server-Backup und keine sichere Benutzeridentifikation. Browser können Tab-Sitzungen wiederherstellen oder duplizieren; eine Wiederherstellung nach Absturz oder Schließen ist nicht garantiert. Gesicherte Texte können Kontaktangaben, Bearbeiternamen und Notizen enthalten.

Fehlender Speicherzugriff und Speicherplatzfehler werden angezeigt. Aktuelle Eingaben bleiben im Arbeitsspeicher bearbeitbar; eine ältere lokale Kopie kann zurückbleiben. Ein fehlgeschlagener API-Aufruf entfernt die Kopie nicht. Erfolgreiches Speichern eines Bereichs kann durch die neue Serverrevision eine ältere Kopie des anderen Bereichs ungültig machen. Solche Kopien werden nicht stillschweigend erneut angewandt.
