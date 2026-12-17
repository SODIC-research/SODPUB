import { ACTIONS, EVENTS, Joyride, STATUS } from "react-joyride";
import type { EventData } from "react-joyride";
import { useEffect, useState } from "react";
import { interactiveJoyrideSteps } from "../data/interactiveJoyrideSteps.js";

type InteractiveJoyrideProps = {
  run: boolean;
  onClose: () => void;
  onTrack: (eventName: string, metadata?: Record<string, unknown>) => void;
};

const stepStorageKey = "sodpub-interactive-joyride-step";
const statusStorageKey = "sodpub-interactive-joyride-status";

const readStoredStep = () => {
  const value = Number(window.localStorage.getItem(stepStorageKey) ?? "0");
  return Number.isFinite(value) ? Math.max(0, Math.min(interactiveJoyrideSteps.length - 1, value)) : 0;
};

export default function InteractiveJoyride({ run, onClose, onTrack }: InteractiveJoyrideProps) {
  const [stepIndex, setStepIndex] = useState(readStoredStep);

  useEffect(() => {
    if (run) {
      setStepIndex(readStoredStep());
      window.localStorage.setItem(statusStorageKey, "running");
    }
  }, [run]);

  const handleEvent = (data: EventData) => {
    const { action, index, status, type } = data;
    if (type === EVENTS.STEP_AFTER) {
      const nextIndex = action === ACTIONS.PREV ? Math.max(index - 1, 0) : Math.min(index + 1, interactiveJoyrideSteps.length - 1);
      setStepIndex(nextIndex);
      window.localStorage.setItem(stepStorageKey, String(nextIndex));
      window.localStorage.setItem(statusStorageKey, "running");
      onTrack("interactive_joyride_step", { index, nextIndex, action });
    }
    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      const nextStatus = status === STATUS.FINISHED ? "finished" : "skipped";
      window.localStorage.setItem(stepStorageKey, status === STATUS.FINISHED ? "0" : String(index));
      window.localStorage.setItem(statusStorageKey, nextStatus);
      onTrack("interactive_joyride_closed", { status, index });
      onClose();
    }
    if (action === ACTIONS.CLOSE) {
      window.localStorage.setItem(stepStorageKey, String(index));
      window.localStorage.setItem(statusStorageKey, "closed");
      onTrack("interactive_joyride_closed", { status: "closed", index });
      onClose();
    }
  };

  return (
    <Joyride
      continuous
      locale={{
        back: "Zurück",
        close: "Schließen",
        last: "Fertig",
        next: "Weiter",
        skip: "Überspringen"
      }}
      onEvent={handleEvent}
      options={{
        arrowColor: "var(--surface)",
        backgroundColor: "var(--surface)",
        beaconSize: 34,
        buttons: ["back", "close", "primary", "skip"],
        closeButtonAction: "skip",
        overlayColor: "rgba(11, 16, 32, 0.68)",
        overlayClickAction: false,
        primaryColor: "var(--accent)",
        skipBeacon: true,
        showProgress: true,
        textColor: "var(--text)",
        zIndex: 120
      }}
      run={run}
      scrollToFirstStep
      stepIndex={stepIndex}
      steps={interactiveJoyrideSteps}
      styles={{
        buttonBack: {
          color: "var(--muted)",
          fontWeight: 800
        },
        buttonClose: {
          color: "var(--muted)"
        },
        buttonPrimary: {
          background: "linear-gradient(135deg, var(--accent-soft), var(--accent))",
          borderRadius: 12,
          color: "var(--ink)",
          fontWeight: 900
        },
        buttonSkip: {
          color: "var(--muted)",
          fontWeight: 800
        },
        tooltip: {
          border: "1px solid var(--border)",
          borderRadius: 18,
          boxShadow: "0 24px 70px rgba(0, 0, 0, 0.34)"
        },
        tooltipTitle: {
          color: "var(--text)",
          fontFamily: "var(--font-heading)",
          fontSize: "1.16rem"
        }
      }}
    />
  );
}
