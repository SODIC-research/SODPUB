export type SodpubKnowledgeEntry = {
  id: string;
  title: string;
  category: string;
  keywords: string[];
  questionExamples: string[];
  answer: string;
  relatedDashboardArea: string;
  importance?: "high" | "medium" | "low";
};

export const noLocalHelpAnswer = "Dazu liegen in der lokalen SODPUB-Hilfe keine Informationen vor.";

export const sodpubAssistantKnowledge: SodpubKnowledgeEntry[] = [
  {
    id: "sodpub-overview",
    title: "Was ist SODPUB?",
    category: "Grundlagen",
    keywords: ["sodpub", "semantic open data publishing", "open data", "publishing", "semantic"],
    questionExamples: ["Was ist SODPUB?", "Wofür steht SODPUB?", "Was macht das Tool?"],
    answer: "SODPUB unterstützt einen nachvollziehbaren Open-Data-Publishing-Prozess: Datei hochladen, prüfen, verbessern, Metadaten vorbereiten, Evidence erzeugen und ein veröffentlichbares Paket herunterladen.",
    relatedDashboardArea: "Overview",
    importance: "high"
  },
  {
    id: "dashboard-goal",
    title: "Ziel des Dashboards",
    category: "Grundlagen",
    keywords: ["dashboard", "ziel", "workbench", "steward", "expert", "freigabe"],
    questionExamples: ["Was ist das Ziel des Dashboards?", "Wobei hilft mir die Workbench?"],
    answer: "Das Dashboard macht den SODPUB-Prozess bedienbar: Open Data Stewards sehen Aufgaben, Status, Review, Qualität, Metadaten, Reports und Downloads an einer Stelle.",
    relatedDashboardArea: "Workbench",
    importance: "high"
  },
  {
    id: "supported-formats",
    title: "Unterstützte Dateiformate",
    category: "Upload",
    keywords: ["csv", "json", "geojson", "dateiformat", "format", "upload"],
    questionExamples: ["Welche Datei kann ich hochladen?", "Unterstützt SODPUB JSON?", "Kann ich GeoJSON nutzen?"],
    answer: "Der Upload-Bereich ist aktuell auf CSV-Dateien ausgelegt. JSON und GeoJSON sind als Open-Data-Formate relevant, werden im lokalen Dashboard-Hinweis aber nicht als aktiver Upload-Pfad garantiert.",
    relatedDashboardArea: "Upload",
    importance: "high"
  },
  {
    id: "upload-requirements",
    title: "Upload-Anforderungen",
    category: "Upload",
    keywords: ["upload", "anforderungen", "datei", "csv", "titel", "beschreibung"],
    questionExamples: ["Was muss ich beim Upload beachten?", "Warum kann ich nicht starten?"],
    answer: "Für den Upload brauchst du eine CSV-Datei. Ein Dataset-Titel und eine Beschreibung helfen später bei Report, Review und Metadaten.",
    relatedDashboardArea: "Upload",
    importance: "high"
  },
  {
    id: "utf8-check",
    title: "UTF-8 Prüfung",
    category: "Validierung",
    keywords: ["utf-8", "encoding", "zeichensatz", "umlaute", "prüfung"],
    questionExamples: ["Was bedeutet UTF-8 Prüfung?", "Warum sind Umlaute kaputt?"],
    answer: "UTF-8 ist der empfohlene Zeichensatz für interoperable Open-Data-Dateien. Wenn Sonderzeichen falsch erscheinen, sollte die Datei vor dem Upload als UTF-8 gespeichert werden.",
    relatedDashboardArea: "Quality",
    importance: "high"
  },
  {
    id: "encoding-problems",
    title: "Encoding-Probleme",
    category: "Fehlerhilfe",
    keywords: ["encoding", "zeichensatz", "sonderzeichen", "kaputte zeichen", "csv fehler"],
    questionExamples: ["Was mache ich bei Encoding-Problemen?", "Warum werden Zeichen falsch angezeigt?"],
    answer: "Encoding-Probleme entstehen oft durch alte Zeichensätze wie Windows-1252. Speichere die Quelle als UTF-8 und lade sie erneut hoch.",
    relatedDashboardArea: "Upload",
    importance: "medium"
  },
  {
    id: "csv-delimiter",
    title: "CSV-Trennzeichen",
    category: "Upload",
    keywords: ["csv", "trennzeichen", "delimiter", "semicolon", "komma", "separator"],
    questionExamples: ["Welches Trennzeichen braucht die CSV?", "Warum werden Spalten falsch erkannt?"],
    answer: "CSV-Dateien müssen ein konsistentes Trennzeichen verwenden. Wenn Spalten falsch erkannt werden, prüfe Komma, Semikolon oder Tabulator und exportiere die Datei erneut konsistent.",
    relatedDashboardArea: "Upload",
    importance: "high"
  },
  {
    id: "column-names",
    title: "Spaltennamen und camelCase",
    category: "Verbesserung",
    keywords: ["spaltennamen", "camelcase", "headers", "column", "schema"],
    questionExamples: ["Warum werden Spaltennamen geändert?", "Was bedeutet camelCase?"],
    answer: "Saubere Spaltennamen erleichtern CSVW, Validierung und spätere RDF- oder Portal-Nutzung. camelCase ist eine gut lesbare Schreibweise ohne Leerzeichen.",
    relatedDashboardArea: "Review",
    importance: "medium"
  },
  {
    id: "mandatory-metadata",
    title: "Pflichtmetadaten",
    category: "Metadata",
    keywords: ["pflichtmetadaten", "metadata", "titel", "beschreibung", "publisher", "license"],
    questionExamples: ["Welche Metadaten sind Pflicht?", "Was fehlt für die Veröffentlichung?"],
    answer: "Typische Pflicht- oder Kernangaben sind Titel, Beschreibung, Publisher, Kontakt, Lizenz und Zugangs- oder Download-URL. Das Metadata Dashboard markiert Pflichtfelder und empfohlene Felder.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "dcat",
    title: "DCAT",
    category: "Metadata",
    keywords: ["dcat", "data catalog vocabulary", "catalog", "dataset", "distribution"],
    questionExamples: ["Was ist DCAT?", "Warum braucht SODPUB DCAT?"],
    answer: "DCAT ist ein W3C-Vokabular zur Beschreibung von Datenkatalogen, Datensätzen, Distributionen und Datendiensten.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "dcat-ap",
    title: "DCAT-AP",
    category: "Metadata",
    keywords: ["dcat-ap", "application profile", "eu", "metadata", "interoperabilität"],
    questionExamples: ["Was bedeutet DCAT-AP?", "Warum ist DCAT-AP wichtig?"],
    answer: "DCAT-AP ist ein europäisches Anwendungsprofil für DCAT. Es präzisiert, welche Metadaten für Open-Data-Portale erwartet oder empfohlen werden.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "dcat-ap-de",
    title: "DCAT-AP.de",
    category: "Metadata",
    keywords: ["dcat-ap.de", "govdata", "deutschland", "metadatenprofil", "open data portal"],
    questionExamples: ["Was ist DCAT-AP.de?", "Brauche ich DCAT-AP.de für deutsche Portale?"],
    answer: "DCAT-AP.de ist die deutsche Profilierung für Open-Data-Metadaten. Sie ist besonders relevant, wenn Daten in deutschen Open-Data-Portalen bereitgestellt werden sollen.",
    relatedDashboardArea: "Metadata",
    importance: "medium"
  },
  {
    id: "csvw",
    title: "CSVW",
    category: "Metadata",
    keywords: ["csvw", "csv on the web", "tabular metadata", "columns", "schema"],
    questionExamples: ["Was ist CSVW?", "Wozu dient CSVW?"],
    answer: "CSVW beschreibt CSV-Dateien maschinenlesbar, zum Beispiel Spalten, Datentypen und Metadaten. Das hilft bei Validierung und semantischer Weiterverarbeitung.",
    relatedDashboardArea: "Metadata",
    importance: "medium"
  },
  {
    id: "shacl-validation",
    title: "SHACL-Validierung",
    category: "Validierung",
    keywords: ["shacl", "validation", "rdf", "shape", "constraints", "validierung"],
    questionExamples: ["Was ist SHACL-Validierung?", "Warum schlägt SHACL fehl?"],
    answer: "SHACL prüft RDF- oder Metadaten gegen formale Shapes. Fehler bedeuten, dass eine Regel verletzt wurde; Warnungen weisen auf Verbesserungsmöglichkeiten hin.",
    relatedDashboardArea: "Quality",
    importance: "high"
  },
  {
    id: "bpmn-workflow",
    title: "BPMN Workflow",
    category: "Workflow",
    keywords: ["bpmn", "workflow", "prozess", "pipeline", "steps"],
    questionExamples: ["Was passiert im BPMN Workflow?", "Welche Prozessschritte gibt es?"],
    answer: "Der Workflow strukturiert den Prozess: Upload, Profiling, Validierung, Verbesserung, Review, Metadaten, RDF/Evidence und Package.",
    relatedDashboardArea: "Progress",
    importance: "high"
  },
  {
    id: "camunda-process",
    title: "Camunda-orchestrierter Prozess",
    category: "Workflow",
    keywords: ["camunda", "orchestrierung", "workflow engine", "prozesssteuerung"],
    questionExamples: ["Was macht Camunda?", "Warum wird Camunda erwähnt?"],
    answer: "Camunda steht für eine prozessorientierte Orchestrierung. Im Dashboard zeigt sich das als nachvollziehbare Abfolge von Verarbeitungsschritten und Artefakten.",
    relatedDashboardArea: "Progress",
    importance: "medium"
  },
  {
    id: "validation-before",
    title: "Validierung vor der Verbesserung",
    category: "Validierung",
    keywords: ["validation before", "vorher", "quality-before", "qualität", "baseline"],
    questionExamples: ["Was bedeutet Validierung vor der Verbesserung?", "Warum gibt es before Werte?"],
    answer: "Die Vorher-Validierung bildet den Ausgangszustand der Datei ab. Sie macht sichtbar, welche Probleme vor der Verbesserung vorhanden waren.",
    relatedDashboardArea: "Quality",
    importance: "medium"
  },
  {
    id: "automatic-improvement",
    title: "Automatische Verbesserung",
    category: "Verbesserung",
    keywords: ["automatische verbesserung", "improvement", "cleanup", "normalisierung", "vorschläge"],
    questionExamples: ["Was wird automatisch verbessert?", "Warum gibt es Vorschläge?"],
    answer: "SODPUB kann technische Verbesserungen oder Vorschläge vorbereiten. Fachliche Entscheidungen bleiben im Review sichtbar und müssen nachvollziehbar freigegeben werden.",
    relatedDashboardArea: "Review",
    importance: "high"
  },
  {
    id: "validation-after",
    title: "Validierung nach der Verbesserung",
    category: "Validierung",
    keywords: ["validation after", "nachher", "quality-after", "quality delta", "verbesserung"],
    questionExamples: ["Was zeigt die Nachher-Validierung?", "Wofür ist Quality Delta?"],
    answer: "Die Nachher-Validierung zeigt, ob Qualität und Struktur nach der Verbesserung besser sind. Der Delta-Vergleich macht Änderungen messbar.",
    relatedDashboardArea: "Quality",
    importance: "medium"
  },
  {
    id: "quality-report",
    title: "Qualitätsbericht",
    category: "Reports",
    keywords: ["qualitätsbericht", "quality report", "report", "metrics", "score"],
    questionExamples: ["Was steht im Qualitätsbericht?", "Wo sehe ich Qualitätswerte?"],
    answer: "Der Qualitätsbericht fasst Prüfungen, Scores, Fehler, Warnungen und Verbesserungen zusammen. Im Dashboard findest du ihn im Quality- und Evidence-Bereich.",
    relatedDashboardArea: "Quality",
    importance: "high"
  },
  {
    id: "download-improved-file",
    title: "Download der verbesserten Datei",
    category: "Download",
    keywords: ["download", "verbesserte datei", "package", "bundle", "paket"],
    questionExamples: ["Was kann ich herunterladen?", "Wo lade ich die verbesserte Datei?"],
    answer: "Nach abgeschlossener Verarbeitung kannst du das Package herunterladen. Es enthält die verbesserten Daten und die zugehörigen Evidence- oder Metadatenartefakte.",
    relatedDashboardArea: "Evidence",
    importance: "high"
  },
  {
    id: "provenance",
    title: "Provenance / PROV-O",
    category: "Evidence",
    keywords: ["provenance", "prov-o", "herkunft", "nachvollziehbarkeit", "evidence"],
    questionExamples: ["Was bedeutet Provenance?", "Warum ist PROV-O wichtig?"],
    answer: "Provenance beschreibt nachvollziehbar, welche Aktivitäten, Daten und Akteure an einer Änderung beteiligt waren. PROV-O ist ein W3C-Modell dafür.",
    relatedDashboardArea: "Evidence",
    importance: "high"
  },
  {
    id: "change-log",
    title: "Änderungen / Change Log",
    category: "Evidence",
    keywords: ["change log", "änderungen", "changeset", "review", "audit"],
    questionExamples: ["Wo sehe ich Änderungen?", "Was wurde geändert?"],
    answer: "Änderungen werden als Review- oder Evidence-Artefakte sichtbar. So kann später geprüft werden, was geändert und fachlich akzeptiert wurde.",
    relatedDashboardArea: "Review",
    importance: "high"
  },
  {
    id: "typical-errors",
    title: "Typische Fehlermeldungen",
    category: "Fehlerhilfe",
    keywords: ["fehler", "fehlermeldung", "invalid", "upload failed", "validation failed"],
    questionExamples: ["Welche typischen Fehler gibt es?", "Warum schlägt die Verarbeitung fehl?"],
    answer: "Typische Ursachen sind ungültige CSV-Struktur, falsches Encoding, inkonsistente Trennzeichen, fehlende Spaltennamen oder unvollständige Metadaten.",
    relatedDashboardArea: "Upload",
    importance: "high"
  },
  {
    id: "invalid-file",
    title: "Was bei ungültiger Datei zu tun ist",
    category: "Fehlerhilfe",
    keywords: ["ungültige datei", "invalid file", "kaputt", "nicht verarbeitbar", "csv"],
    questionExamples: ["Was mache ich bei ungültiger Datei?", "Wie repariere ich meine CSV?"],
    answer: "Prüfe Encoding, Trennzeichen, Kopfzeile, leere Pflichtspalten und Sonderzeichen. Exportiere die Datei anschließend erneut als UTF-8-CSV.",
    relatedDashboardArea: "Upload",
    importance: "high"
  },
  {
    id: "warning-vs-error",
    title: "Unterschied Warnung vs Fehler",
    category: "Validierung",
    keywords: ["warnung", "fehler", "warning", "error", "validierung"],
    questionExamples: ["Was ist der Unterschied zwischen Warnung und Fehler?", "Kann ich trotz Warnungen exportieren?"],
    answer: "Ein Fehler blockiert meist einen validen Export oder eine Freigabe. Eine Warnung zeigt Qualitäts- oder Vollständigkeitspotenzial, muss aber fachlich bewertet werden.",
    relatedDashboardArea: "Quality",
    importance: "high"
  },
  {
    id: "open-data-portals",
    title: "Open-Data-Portale",
    category: "Publishing",
    keywords: ["open-data-portal", "portal", "govdata", "publishing", "veröffentlichung"],
    questionExamples: ["Wofür sind Open-Data-Portale wichtig?", "Wie hilft SODPUB beim Portal-Upload?"],
    answer: "Open-Data-Portale veröffentlichen Datensätze auffindbar und nachnutzbar. SODPUB bereitet Daten, Metadaten und Nachweise für diesen Übergang vor.",
    relatedDashboardArea: "Readiness",
    importance: "medium"
  },
  {
    id: "interoperability",
    title: "Interoperabilität",
    category: "Publishing",
    keywords: ["interoperabilität", "maschinenlesbar", "standards", "dcat", "csvw"],
    questionExamples: ["Was bedeutet Interoperabilität?", "Warum sind Standards wichtig?"],
    answer: "Interoperabilität bedeutet, dass Daten von unterschiedlichen Systemen verstanden werden können. Standards wie DCAT, DCAT-AP und CSVW unterstützen das.",
    relatedDashboardArea: "Metadata",
    importance: "medium"
  },
  {
    id: "metadata-quality",
    title: "Metadatenqualität",
    category: "Metadata",
    keywords: ["metadatenqualität", "vollständigkeit", "quality", "metadata", "recommended"],
    questionExamples: ["Wie verbessere ich Metadaten?", "Was macht gute Metadaten aus?"],
    answer: "Gute Metadaten sind vollständig, verständlich, aktuell und standardkonform. Fülle Pflichtfelder zuerst aus und ergänze empfohlene Felder wie Keywords, Themes und Kontakt.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "license",
    title: "Lizenzangaben",
    category: "Metadata",
    keywords: ["lizenz", "license", "cc-by", "cc0", "rechte", "nutzung"],
    questionExamples: ["Welche Lizenz soll ich angeben?", "Warum braucht der Datensatz eine Lizenz?"],
    answer: "Eine Lizenz klärt die Nachnutzung. Für Open Data sind klare, maschinenlesbare Lizenz-URIs wichtig, zum Beispiel CC BY, CC0 oder nationale Open-Data-Lizenzen.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "publisher",
    title: "Publisher-Angaben",
    category: "Metadata",
    keywords: ["publisher", "herausgeber", "organisation", "foaf agent", "kontakt"],
    questionExamples: ["Was ist ein Publisher?", "Welche Publisher-Angaben brauche ich?"],
    answer: "Der Publisher ist die veröffentlichende Organisation oder Person. Im Metadata Dashboard wird er als Agent gepflegt und mit dem Katalog oder Datensatz verknüpft.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "theme-mapping",
    title: "Kategorie / Theme Mapping",
    category: "Metadata",
    keywords: ["theme", "kategorie", "mapping", "data-theme", "skos concept"],
    questionExamples: ["Was ist Theme Mapping?", "Welche Kategorie soll ich wählen?"],
    answer: "Themes ordnen Datensätze fachlich ein. Nutze kontrollierte Vokabulare, damit Portale den Datensatz korrekt filtern und finden können.",
    relatedDashboardArea: "Metadata",
    importance: "medium"
  },
  {
    id: "accessibility",
    title: "Barrierefreiheit im Dashboard",
    category: "UX",
    keywords: ["barrierefreiheit", "accessibility", "tastatur", "focus", "aria"],
    questionExamples: ["Ist das Dashboard barrierefrei?", "Kann ich es mit Tastatur bedienen?"],
    answer: "Das Dashboard nutzt sichtbare Fokuszustände, ARIA-Labels und tastaturbedienbare Controls. Das unterstützt nicht-technische Personen bei Review und Freigabe.",
    relatedDashboardArea: "Dashboard",
    importance: "medium"
  },
  {
    id: "progress-panel",
    title: "Fortschrittsanzeige",
    category: "Workflow",
    keywords: ["fortschritt", "progress", "status", "pipeline", "prozessschritte"],
    questionExamples: ["Was zeigt die Fortschrittsanzeige?", "Wo sehe ich den Status?"],
    answer: "Die Fortschrittsanzeige zeigt, wo der aktuelle Job im Prozess steht: Upload, Analyse, Review, Package und Freeze.",
    relatedDashboardArea: "Progress",
    importance: "high"
  },
  {
    id: "local-privacy",
    title: "Datenschutz: lokale Assistenz ohne Datenübertragung",
    category: "Datenschutz",
    keywords: ["datenschutz", "lokal", "offline", "keine api", "keine ki", "privacy"],
    questionExamples: ["Sind meine Daten privat?", "Sendet der Assistent meine Fragen an eine KI?", "Funktioniert die Hilfe offline?"],
    answer: "Die lokale Hilfe läuft vollständig im Browser. Sie verwendet eine lokale Wissensbasis und sendet keine Chat-Eingaben an Server, Cloud-Dienste oder KI-APIs.",
    relatedDashboardArea: "Assistant",
    importance: "high"
  },
  {
    id: "review-accept-all",
    title: "Accept All im Review",
    category: "Review",
    keywords: ["accept all", "review", "freigabe", "vorschläge", "änderungen"],
    questionExamples: ["Was macht Accept All?", "Wann soll ich alle Vorschläge akzeptieren?"],
    answer: "Accept All übernimmt alle offenen Vorschläge gesammelt. Nutze das nur, wenn die vorgeschlagenen Änderungen fachlich plausibel geprüft sind.",
    relatedDashboardArea: "Review",
    importance: "medium"
  },
  {
    id: "metadata-export",
    title: "Metadata Export",
    category: "Metadata",
    keywords: ["json-ld", "turtle", "export", "dcat", "metadata dashboard"],
    questionExamples: ["Was exportiert das Metadata Dashboard?", "Warum ist Export deaktiviert?"],
    answer: "Das Metadata Dashboard kann lokale Drafts als JSON sowie validierte Metadaten als JSON-LD und Turtle exportieren. Exporte bleiben deaktiviert, solange Fehler vorhanden sind.",
    relatedDashboardArea: "Metadata",
    importance: "high"
  },
  {
    id: "reports",
    title: "Reports",
    category: "Reports",
    keywords: ["report", "html report", "evidence", "bericht", "download"],
    questionExamples: ["Wo finde ich den Report?", "Was ist im Report enthalten?"],
    answer: "Reports fassen Verarbeitung, Qualität und Evidence zusammen. Im Expert Mode findest du Links im Evidence- und Docs-Bereich, abhängig vom Jobstatus.",
    relatedDashboardArea: "Evidence",
    importance: "medium"
  },
  {
    id: "graph",
    title: "Semantic Graph",
    category: "Graph",
    keywords: ["graph", "rdf", "neo4j", "semantic graph", "metadata"],
    questionExamples: ["Was zeigt der Graph?", "Warum gibt es einen Semantic Graph?"],
    answer: "Der Graph-Bereich visualisiert den semantischen Zusammenhang zwischen Dataset, Metadata, Activity, Agent und Evidence.",
    relatedDashboardArea: "Graph",
    importance: "low"
  }
];
