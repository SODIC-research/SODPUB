import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { assistantQuickActions, searchLocalAssistantKnowledge } from "../../services/localAssistantSearch.js";
import type { AssistantConfidence, AssistantSearchResponse } from "../../services/localAssistantSearch.js";

export type SodpubLocalAssistantProps = {
  initialContext?: string;
  initialQuestion?: string;
};

type Message = {
  id: string;
  role: "assistant" | "user";
  text: string;
  confidence?: AssistantConfidence;
  sourceLabel?: string;
  category?: string;
  area?: string;
};

const confidenceLabel: Record<AssistantConfidence, string> = {
  high: "hohe Trefferqualität",
  medium: "mittlere Trefferqualität",
  low: "niedrige Trefferqualität"
};

const initialAssistantMessage = (context?: string): Message => ({
  id: crypto.randomUUID(),
  role: "assistant",
  text: context
    ? `Ich bin die lokale SODPUB-Hilfe für ${context}. Stelle eine Frage oder nutze eine Quick Action.`
    : "Ich bin die lokale SODPUB-Hilfe. Stelle eine Frage oder nutze eine Quick Action.",
  sourceLabel: "Lokale Hilfe",
  area: context
});

const responseToMessage = (response: AssistantSearchResponse): Message => ({
  id: crypto.randomUUID(),
  role: "assistant",
  text: response.answer,
  confidence: response.confidence,
  sourceLabel: response.sourceLabel,
  category: response.hits[0]?.entry.category,
  area: response.hits[0]?.entry.relatedDashboardArea
});

export default function SodpubLocalAssistant({ initialContext, initialQuestion }: SodpubLocalAssistantProps) {
  const [open, setOpen] = useState(true);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>(() => [initialAssistantMessage(initialContext)]);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => assistantQuickActions, []);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  useEffect(() => {
    if (open && initialQuestion && !searched) {
      setSearched(true);
      ask(initialQuestion);
    }
  }, [open, initialQuestion, searched]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [messages]);

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const response = searchLocalAssistantKnowledge(trimmed);
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: trimmed },
      responseToMessage(response)
    ]);
    setInput("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(input);
  };

  return (
    <aside className={`localAssistant ${open ? "open" : ""}`} data-local-assistant aria-label="Lokaler SODPUB Hilfe-Assistent">
      <button
        type="button"
        className="assistantFab"
        aria-label={open ? "Lokale SODPUB-Hilfe schließen" : "Lokale SODPUB-Hilfe öffnen"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">?</span>
      </button>

      {open && (
        <section className="assistantPanel glassPanel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
          <div className="assistantHeader">
            <div>
              <p className="eyebrow">Lokale Hilfe</p>
              <h2 id="assistant-title">SODPUB Assistant</h2>
            </div>
            <button type="button" className="iconButton" aria-label="Assistent schließen" onClick={() => setOpen(false)}>×</button>
          </div>

          <p className="assistantPrivacy">
            Diese Hilfe arbeitet vollständig lokal im Browser. Es werden keine Eingaben an einen Server oder eine KI-API gesendet.
          </p>

          <div className="assistantQuickActions" aria-label="Vorschlagsfragen">
            {suggestions.map((question) => (
              <button key={question} type="button" onClick={() => ask(question)}>
                {question}
              </button>
            ))}
          </div>

          <div className="assistantTranscript" ref={transcriptRef} aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`assistantMessage ${message.role}`}>
                <p>{message.text}</p>
                {message.role === "assistant" && (
                  <div className="assistantSource">
                    <span>{message.sourceLabel ?? "Lokale Hilfe"}</span>
                    {message.category && <span>{message.category}</span>}
                    {message.area && <span>{message.area}</span>}
                    {message.confidence && <span>{confidenceLabel[message.confidence]}</span>}
                  </div>
                )}
              </article>
            ))}
          </div>

          <form className="assistantInputBar" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Frage zur lokalen SODPUB-Hilfe"
              aria-label="Frage an die lokale SODPUB-Hilfe"
            />
            <button type="submit" className="primaryAction compactAction" disabled={!input.trim()}>
              Senden
            </button>
          </form>
        </section>
      )}
    </aside>
  );
}
