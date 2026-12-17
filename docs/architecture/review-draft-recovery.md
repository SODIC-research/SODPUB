# Lokale Wiederherstellung von Review-Entwürfen

Ergänzend gibt es jetzt [ausdrücklich gespeicherte Serverentwürfe](server-workbench-drafts.md) für denselben CSV-Review sowie Metadaten und kuratierte Zuordnungen. Sie können im persönlichen Modus mit demselben Konto auch in einem anderen Browser geladen werden; lokale und gemeinsame Zugänge verwenden eine gekennzeichnete gemeinsame Serverkopie. Die folgende Beschreibung betrifft weiterhin ausschließlich den automatisch gesicherten Tab-Speicher.

Die Workbench sichert offene CSV-Review-Entscheidungen nach jeder Bearbeitung im `sessionStorage` des aktuellen Browser-Tabs. Gespeichert werden Annahme/Ablehnung, bearbeitete Zielwerte, Begründungen und die zugehörigen Vorschläge. Dies ist eine Wiederherstellungshilfe, keine Übermittlung an den Server und kein abgeschlossener Review.

## Bedienung

Die ergänzende Serverablage bietet auch **JSON-Entwurf wiederaufnehmen** für zuvor ausdrücklich heruntergeladene Entwurfsdateien. Dabei müssen Auftrag, Editor und aktueller Vorschlagsstand genau passen. Erst eine zusätzliche Bestätigung ersetzt die Editor-Eingaben; der Review wird weiterhin separat abgesendet.

Nach dem Neuladen oder der Rückkehr zu einem Auftrag bietet die Workbench **Review-Entwurf wiederherstellen** an. Bis zur Entscheidung bleiben die Review-Felder und das Absenden gesperrt. Wiederherstellen übernimmt die offenen Entscheidungen, ohne sie abzusenden. Danach können sie weiter bearbeitet oder ausdrücklich abgeschlossen werden.

**Review-Entwurf löschen und zurücksetzen** entfernt nach Bestätigung die lokale Kopie und setzt offene Entscheidungen zurück. Ein bestätigter Wechsel zu einem anderen Auftrag löscht die lokale Review-Kopie dagegen nicht. Erfolgreich abgeschlossene Reviews verwenden ausschließlich den vom Server gelieferten Verlauf; die lokale Kopie wird entfernt. Fehler beim Zugriff auf den Browserspeicher werden angezeigt, die Bearbeitung im Arbeitsspeicher bleibt möglich.

## Zuordnung und Grenzen

- Der Speicherschlüssel unterscheidet API-Basisadresse, Job-ID und im persönlichen Modus das angemeldete Konto. Andere Aufträge/Konten erhalten keine Vorschläge aus dieser lokalen Kopie.
- Das gespeicherte Format ist versioniert. Die vollständige aktuelle Vorschlagsliste muss übereinstimmen; IDs, Anzahl, Entscheidungstypen, Zielwerte und Begründungen werden geprüft.
- Beschädigte, unvollständige oder veraltete Kopien werden nicht teilweise übernommen. Sie müssen ausdrücklich gelöscht werden, bevor ein neuer Review begonnen wird.
- Die Wiederherstellung funktioniert im selben Browser-Tab nach einem Reload und beim Zurückwechseln zum Auftrag. Es gibt keine geräteübergreifende Speicherung und keine garantierte Wiederherstellung nach Schließen des Tabs oder Browserabsturz. Browser können Sitzungen einschließlich Tab-Speicher wiederherstellen oder beim Duplizieren eines Tabs kopieren.
- Die lokale Kopie kann ursprüngliche CSV-Werte und Bearbeitungsnotizen enthalten. Sie wird nicht als Server-Backup, Identitätsnachweis oder Audit-Ereignis behandelt. Der bestehende API-Review prüft weiterhin alle übermittelten Entscheidungen.
- Metadaten- und semantische Mapping-Entwürfe verwenden eine [separate Wiederherstellung mit Versionsbindung](editor-draft-recovery.md). Ihre Warnungen beim Verlassen bleiben bestehen.

Ein fehlgeschlagener Speicherversuch lässt gegebenenfalls eine ältere lokale Kopie zurück. Die sichtbare Fehlermeldung bedeutet deshalb, dass die letzte Eingabe nicht zuverlässig wiederherstellbar ist. Die lokale Wiederherstellung ersetzt keine dauerhafte Speicherung des abgeschlossenen Reviews und seiner Evidenz.
