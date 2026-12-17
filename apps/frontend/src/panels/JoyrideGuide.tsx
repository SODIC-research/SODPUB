import type { CSSProperties } from "react";

type JoyrideGuideProps = {
  open: boolean;
  onClose: () => void;
  onTrack: (eventName: string, metadata?: Record<string, unknown>) => void;
};

type TourStep = {
  title: string;
  text: string;
  area: string;
  clip: "upload" | "progress" | "steward" | "review" | "metadata" | "dcat" | "evidence" | "quality" | "graph" | "assistant";
  points: string[];
};

const steps: TourStep[] = [
  {
    title: "CSV hochladen",
    text: "Starte mit einer sauberen CSV-Datei, Titel und Beschreibung. Der Upload ist der Einstieg in die gesamte Pipeline.",
    area: "Upload",
    clip: "upload",
    points: ["CSV auswählen", "Titel prüfen", "Upload starten"]
  },
  {
    title: "Prozessfortschritt verstehen",
    text: "Die Fortschrittsanzeige zeigt, wo der aktuelle Job steht und welche Verarbeitungsschritte bereits erreicht sind.",
    area: "Progress",
    clip: "progress",
    points: ["Upload", "Analyse", "Review", "Package", "Freeze"]
  },
  {
    title: "Open Data Steward Mode",
    text: "Der Steward Mode zeigt nicht-technischen Personen die nächste Aufgabe, Freigabeampel und einfache Statuskarten.",
    area: "Workbench",
    clip: "steward",
    points: ["Nächste Aufgabe", "Freigabeampel", "Portal-Vorschau"]
  },
  {
    title: "Review abschließen",
    text: "Im Review prüfst du Vorschläge und kannst offene Änderungen gesammelt mit Accept All übernehmen.",
    area: "Review",
    clip: "review",
    points: ["Vorschläge prüfen", "Accept All", "Evidence erzeugen"]
  },
  {
    title: "Metadata Dashboard nutzen",
    text: "Im Expert Mode pflegst du DCAT-AP-Metadaten lokal, inklusive Pflichtfeldern, empfohlenen Angaben und Inline-Validierung.",
    area: "Metadata",
    clip: "metadata",
    points: ["Catalog", "Dataset", "Distribution", "Data Service"]
  },
  {
    title: "DCAT-AP exportieren",
    text: "Sobald keine Fehler mehr vorhanden sind, kannst du Metadaten als JSON, JSON-LD oder Turtle exportieren.",
    area: "Metadata",
    clip: "dcat",
    points: ["Validieren", "JSON-LD", "Turtle"]
  },
  {
    title: "Evidence und Reports finden",
    text: "Der Evidence-Bereich bündelt Artefakte, Reports und Downloads, damit die Veröffentlichung nachvollziehbar bleibt.",
    area: "Evidence",
    clip: "evidence",
    points: ["Artifact Index", "HTML Report", "Package"]
  },
  {
    title: "Qualität vergleichen",
    text: "Quality zeigt Vorher/Nachher-Werte und macht sichtbar, ob sich Struktur und Metadatenqualität verbessert haben.",
    area: "Quality",
    clip: "quality",
    points: ["Before", "After", "Delta"]
  },
  {
    title: "Readiness und Graph prüfen",
    text: "Readiness-Gates und Semantic Graph helfen bei Release-Entscheidung, Provenance und semantischem Kontext.",
    area: "Graph",
    clip: "graph",
    points: ["Release Gates", "RDF-Kontext", "Provenance"]
  },
  {
    title: "Lokale Hilfe verwenden",
    text: "Der Assistant beantwortet typische Fragen direkt im Browser anhand der lokalen SODPUB-Wissensbasis.",
    area: "Assistant",
    clip: "assistant",
    points: ["Keine KI-API", "Keine Serverfragen", "Quick Actions"]
  }
];

function TourClip({ step }: { step: TourStep }) {
  return (
    <div className={`tourClip ${step.clip}`} role="img" aria-label={`${step.title} Tutorial-Clip`}>
      <div className="tourClipTopbar">
        <span />
        <span />
        <span />
        <strong>{step.area}</strong>
      </div>
      <div className="tourClipStage">
        <span className="tourCursor" />
        {step.points.map((point, index) => (
          <i key={point} style={{ "--clip-index": index } as CSSProperties}>
            {point}
          </i>
        ))}
      </div>
    </div>
  );
}

export default function JoyrideGuide({ open, onClose, onTrack }: JoyrideGuideProps) {
  if (!open) return null;

  return (
    <div className="tourOverlay" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tourPanel glassPanel">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Guided Tour</p>
            <h2 id="tour-title">SODPUB Frontend kurz erklärt</h2>
          </div>
          <button
            type="button"
            className="iconButton"
            aria-label="Tour schließen"
            onClick={() => {
              onTrack("joyride_closed");
              onClose();
            }}
          >
            ×
          </button>
        </div>
        <div className="tourSteps">
          {steps.map((step, index) => (
            <article key={step.title} className="tourStep">
              <TourClip step={step} />
              <div>
                <span className="stepNumber">{index + 1}</span>
                <p className="eyebrow">{step.area}</p>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <div className="tourPointList">
                  {step.points.map((point) => <span key={point}>{point}</span>)}
                </div>
              </div>
            </article>
          ))}
        </div>
        <button
          type="button"
          className="primaryAction"
          onClick={() => {
            onTrack("joyride_completed", { steps: steps.length });
            onClose();
          }}
        >
          Verstanden
        </button>
      </div>
    </div>
  );
}
