# Münster-Korpus: technische Verifikation

Stand: **04.10.2026**. Geprüft wurde die Vorbereitung des Kandidaten K2, keine Wirksamkeit von SODPUB und keine fachliche Richtigkeit sämtlicher Quelldaten.

- Vier am 02.10.2026 gesicherte Downloaddateien gegen Größe und SHA-256 ihrer Abrufbelege geprüft.
- Veröffentlichte MD5 der Original-CSV stimmt mit den gesicherten Bytes überein.
- 627 Originalzeilen, alle für 2024; 20 deterministisch gewählte Zeilen, vier Originalfelder plus Studien-ID.
- CSV und Auswahlmanifest aus zwei CLI-Ausführungen bytegleich; alle ausgewählten Feldwerte zusätzlich gegen die Originaltabelle geprüft.
- Vier leere Bewertungsbögen erzeugt: R1/R2 mit je 105 Reparaturzielen und fünf Mappingzielen. Keine Bewertungen oder SODPUB-Vorschläge eingetragen.
- Vier neue automatisierte Tests prüfen Auswahl und Originalzeilenbezug, UTF-8/BOM und Werterhalt, ungültige Eingaben, Reproduktion, Überschreibschutz und die gesicherten Artefakthashes.
- `npm.cmd test`: **1.160 bestanden, 0 fehlgeschlagen**, einschließlich Core-Build. Lokales Protokoll: `data/muenster-corpus-full-tests.log`.

[Herkunft, Lizenz, Grenzen und Reproduktion](corpus/K2-muenster-2024.md). Quellenarchiv und leere Arbeitsbögen liegen lokal im ignorierten `data/`-Verzeichnis; die dauerhafte Studienarchivierung bleibt erforderlich. Drei weitere Quellenstände sowie unabhängige Bewertungen, Freigabe und Teilnehmererhebung stehen aus.
