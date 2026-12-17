import type { Step } from "react-joyride";

export const interactiveJoyrideSteps: Step[] = [
  {
    target: "body",
    title: "SODPUB Einstieg",
    content: "Willkommen im SODPUB Dashboard. Diese interaktive Tour führt dich Schritt für Schritt durch Upload, Fortschritt, Sprache, Theme, Workbench und lokale Hilfe.",
    placement: "center",
    skipBeacon: true
  },
  {
    target: ".heroActions",
    title: "Hauptaktionen",
    content: "Wähle eine CSV aus, öffne die visuelle Guided Tour oder starte dieses interaktive Erkunden.",
    placement: "right"
  },
  {
    target: ".languageSegmented",
    title: "Sprache wechseln",
    content: "Schalte hier zwischen Deutsch und Englisch um. Die Flagge plus DE oder EN zeigt die aktive Sprache klar an.",
    placement: "right"
  },
  {
    target: "#progress-panel",
    title: "Prozessfortschritt",
    content: "Die Fortschrittsanzeige zeigt den aktuellen Stand von Upload, Analyse, Review, Package und Freeze.",
    placement: "top"
  },
  {
    target: "#upload-panel",
    title: "CSV Upload",
    content: "Hier lädst du die CSV-Datei hoch und ergänzt Titel und Beschreibung für die spätere Veröffentlichung.",
    placement: "top"
  },
  {
    target: ".jobPanel",
    title: "Laufende Jobs",
    content: "In diesem Bereich findest du vorhandene Jobs und die aktuell laufende CSV-Datei.",
    placement: "left"
  },
  {
    target: ".workbenchPanel",
    title: "Workbench",
    content: "Die Workbench enthält den Open Data Steward Mode und den Expert Mode für Review, Evidence, Metadata und Readiness.",
    placement: "top"
  },
  {
    target: ".modeSwitch",
    title: "Steward oder Expert",
    content: "Der Steward Mode ist für nicht-technische Freigaben. Der Expert Mode zeigt detaillierte Artefakte und Metadaten.",
    placement: "bottom"
  },
  {
    target: ".localAssistant",
    title: "Lokale Hilfe",
    content: "Der Assistant beantwortet Fragen lokal im Browser. Es werden keine Fragen an eine KI-API oder einen Server gesendet.",
    placement: "left"
  }
];
