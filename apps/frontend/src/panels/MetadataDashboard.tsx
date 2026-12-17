import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import {
  addResourceToDraft,
  createInitialDraft,
  emptyValueForField,
  getResourceOptions,
  normalizeImportedDraft,
  removeResourceFromDraft,
  schema,
  toJsonLd,
  toTurtle,
  touchDraft,
  updateResourceInDraft,
  validateDraft,
  vocabularies
} from "../metadataDcatSchema.js";
import type { ChecksumValue, FieldConfig, FieldValue, LangLiteral, MetadataDraft, PeriodValue, Resource, ResourceKind, UriValue, ValidationIssue } from "../metadataDcatSchema.js";

type StepKey = "catalog" | "dataset" | "distribution" | "dataService" | "agents" | "vocabularies" | "review";

const storageKey = "sodpub-dcat-ap-metadata-dashboard";

const steps: Array<{ id: StepKey; label: string; detail: string }> = [
  { id: "catalog", label: "Catalog", detail: "Portal-level metadata" },
  { id: "dataset", label: "Dataset", detail: "Dataset description" },
  { id: "distribution", label: "Distribution", detail: "Files and access URLs" },
  { id: "dataService", label: "Data Service", detail: "API and endpoint metadata" },
  { id: "agents", label: "Agents", detail: "Publisher and contacts" },
  { id: "vocabularies", label: "Vocabularies", detail: "Controlled values" },
  { id: "review", label: "Review", detail: "Validation and export" }
];

const statusLabel = {
  mandatory: "Mandatory",
  recommended: "Recommended",
  optional: "Optional"
};

const asLangLiteral = (value: FieldValue | undefined): LangLiteral => typeof value === "object" && value !== null && "value" in value && "language" in value ? value : { value: "", language: "de" };
const asUriValue = (value: FieldValue | undefined): UriValue => typeof value === "object" && value !== null && "uri" in value ? value : { uri: typeof value === "string" ? value : "", label: "" };
const asPeriodValue = (value: FieldValue | undefined): PeriodValue => typeof value === "object" && value !== null && ("startDate" in value || "endDate" in value) ? value : { startDate: "", endDate: "" };
const asChecksumValue = (value: FieldValue | undefined): ChecksumValue => typeof value === "object" && value !== null && ("algorithm" in value || "checksumValue" in value) ? value : { algorithm: vocabularies.checksumAlgorithms[1], checksumValue: "" };

const downloadText = (name: string, content: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

const resourceCollectionLabel = (kind: ResourceKind) => schema[kind].label.replace(/^[^:]+:/, "");

function IssueList({ issues }: { issues: ValidationIssue[] }) {
  if (issues.length === 0) return <p className="muted emptyState">No issues in this section.</p>;
  return (
    <div className="metadataIssueList">
      {issues.map((item, index) => (
        <div key={`${item.resourceId}-${item.property}-${index}`} className={item.level}>
          <strong>{item.resourceLabel}</strong>
          <span>{item.property}</span>
          <p>{item.message}</p>
        </div>
      ))}
    </div>
  );
}

function FieldValueEditor({
  draft,
  field,
  value,
  onChange
}: {
  draft: MetadataDraft;
  field: FieldConfig;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
}) {
  if (field.type === "langLiteral") {
    const literal = asLangLiteral(value);
    return (
      <div className="fieldValueGrid two">
        <input value={literal.value} onChange={(event) => onChange({ ...literal, value: event.target.value })} placeholder="Literal value" />
        <select value={literal.language} onChange={(event) => onChange({ ...literal, language: event.target.value })}>
          <option value="de">de</option>
          <option value="en">en</option>
          <option value="fr">fr</option>
          <option value="es">es</option>
        </select>
      </div>
    );
  }

  if (field.type === "literal") {
    return <input value={String(value ?? "")} onChange={(event) => onChange(event.target.value)} placeholder="Text value" />;
  }

  if (field.type === "uri") {
    return <input value={typeof value === "string" ? value : asUriValue(value).uri} onChange={(event) => onChange(event.target.value)} placeholder={field.property === "vcard:hasEmail" ? "mailto:name@example.org" : field.property === "vcard:hasTelephone" ? "tel:+49123456789" : "https://example.org/resource"} />;
  }

  if (field.type === "dateTime") {
    return <input value={String(value ?? "")} onChange={(event) => onChange(event.target.value)} placeholder="YYYY-MM-DD or ISO date-time" />;
  }

  if (field.type === "number") {
    return <input type="number" min="0" value={typeof value === "number" ? value : 0} onChange={(event) => onChange(Number(event.target.value))} />;
  }

  if (field.type === "vocabulary") {
    const uriValue = asUriValue(value);
    const vocabulary = field.vocabulary ? vocabularies[field.vocabulary] : [];
    return (
      <div className="fieldValueGrid three">
        <select
          value={uriValue.uri}
          onChange={(event) => {
            const selected = vocabulary.find((item) => item.uri === event.target.value);
            onChange(selected ? { ...selected } : { ...uriValue, uri: event.target.value });
          }}
        >
          <option value="">Manual URI</option>
          {vocabulary.map((item) => <option key={item.uri} value={item.uri}>{item.label}</option>)}
        </select>
        <input value={uriValue.uri} onChange={(event) => onChange({ ...uriValue, uri: event.target.value })} placeholder="URI or media type" />
        <input value={uriValue.label ?? ""} onChange={(event) => onChange({ ...uriValue, label: event.target.value })} placeholder="Label" />
      </div>
    );
  }

  if (field.type === "agent" || field.type === "contact" || field.type === "datasetRef" || field.type === "distributionRef" || field.type === "dataServiceRef") {
    const uriValue = asUriValue(value);
    const options = getResourceOptions(draft, field.type);
    return (
      <div className="fieldValueGrid three">
        <select
          value={uriValue.uri}
          onChange={(event) => {
            const selected = options.find((item) => item.uri === event.target.value);
            onChange(selected ? { ...selected } : { ...uriValue, uri: event.target.value });
          }}
        >
          <option value="">Manual reference</option>
          {options.map((item) => <option key={item.uri} value={item.uri}>{item.label ?? item.uri}</option>)}
        </select>
        <input value={uriValue.uri} onChange={(event) => onChange({ ...uriValue, uri: event.target.value })} placeholder="Local resource or URI" />
        <input value={uriValue.label ?? ""} onChange={(event) => onChange({ ...uriValue, label: event.target.value })} placeholder="Label" />
      </div>
    );
  }

  if (field.type === "period") {
    const period = asPeriodValue(value);
    return (
      <div className="fieldValueGrid two">
        <input value={period.startDate ?? ""} onChange={(event) => onChange({ ...period, startDate: event.target.value })} placeholder="Start date" />
        <input value={period.endDate ?? ""} onChange={(event) => onChange({ ...period, endDate: event.target.value })} placeholder="End date" />
      </div>
    );
  }

  if (field.type === "checksum") {
    const checksum = asChecksumValue(value);
    return (
      <div className="fieldValueGrid three">
        <select
          value={checksum.algorithm?.uri ?? ""}
          onChange={(event) => {
            const selected = vocabularies.checksumAlgorithms.find((item) => item.uri === event.target.value);
            onChange({ ...checksum, algorithm: selected });
          }}
        >
          {vocabularies.checksumAlgorithms.map((item) => <option key={item.uri} value={item.uri}>{item.label}</option>)}
        </select>
        <input value={checksum.algorithm?.uri ?? ""} onChange={(event) => onChange({ ...checksum, algorithm: { uri: event.target.value, label: checksum.algorithm?.label ?? "" } })} placeholder="Algorithm URI" />
        <input value={checksum.checksumValue ?? ""} onChange={(event) => onChange({ ...checksum, checksumValue: event.target.value })} placeholder="Checksum value" />
      </div>
    );
  }

  return null;
}

function FieldEditor({
  draft,
  resource,
  field,
  issues,
  onResourceChange
}: {
  draft: MetadataDraft;
  resource: Resource;
  field: FieldConfig;
  issues: ValidationIssue[];
  onResourceChange: (resource: Resource) => void;
}) {
  const values = resource.fields[field.property] ?? [];
  const canAdd = field.max === null || values.length < field.max;
  const fieldIssues = issues.filter((item) => item.resourceId === resource.id && item.property === field.property);
  const content = (
    <div className={`metadataField ${field.status}`}>
      <div className="metadataFieldHeader">
        <div>
          <strong>{field.label}</strong>
          <span>{field.property} · {field.min}..{field.max ?? "n"}</span>
        </div>
        <span className={`fieldBadge ${field.status}`}>{statusLabel[field.status]}</span>
      </div>
      <p>{field.help}</p>
      <div className="metadataValueStack">
        {values.map((value, index) => (
          <div className="metadataValueRow" key={`${field.property}-${index}`}>
            <FieldValueEditor
              draft={draft}
              field={field}
              value={value}
              onChange={(nextValue) => {
                const nextValues = [...values];
                nextValues[index] = nextValue;
                onResourceChange({ ...resource, fields: { ...resource.fields, [field.property]: nextValues } });
              }}
            />
            <button
              type="button"
              className="metadataIconButton"
              aria-label={`Remove ${field.label}`}
              onClick={() => onResourceChange({ ...resource, fields: { ...resource.fields, [field.property]: values.filter((_, itemIndex) => itemIndex !== index) } })}
            >
              -
            </button>
          </div>
        ))}
      </div>
      <div className="metadataFieldActions">
        <button
          type="button"
          className="secondaryAction compactAction"
          disabled={!canAdd}
          onClick={() => onResourceChange({ ...resource, fields: { ...resource.fields, [field.property]: [...values, emptyValueForField(field, draft)] } })}
        >
          Add value
        </button>
      </div>
      {fieldIssues.map((item, index) => <p key={index} className={`fieldIssue ${item.level}`}>{item.message}</p>)}
    </div>
  );

  if (field.status === "optional") {
    return (
      <details className="metadataOptionalField">
        <summary>{field.label}<span>{field.property}</span></summary>
        {content}
      </details>
    );
  }

  return content;
}

function ResourceForm({
  draft,
  resource,
  issues,
  onResourceChange
}: {
  draft: MetadataDraft;
  resource: Resource;
  issues: ValidationIssue[];
  onResourceChange: (resource: Resource) => void;
}) {
  const fields = schema[resource.type].fields;
  const visibleFields = fields.filter((field) => field.status !== "optional");
  const optionalFields = fields.filter((field) => field.status === "optional");

  return (
    <div className="metadataResourceForm">
      <div className="metadataResourceHeader">
        <div>
          <p className="eyebrow">{schema[resource.type].label}</p>
          <h3>{resource.label}</h3>
        </div>
        <div className="fieldValueGrid two">
          <input value={resource.label} onChange={(event) => onResourceChange({ ...resource, label: event.target.value })} aria-label="Resource label" />
          <input value={resource.uri ?? ""} onChange={(event) => onResourceChange({ ...resource, uri: event.target.value })} aria-label="Resource URI" placeholder="Optional public URI" />
        </div>
      </div>
      <div className="metadataFieldGrid">
        {visibleFields.map((field) => (
          <FieldEditor key={field.property} draft={draft} resource={resource} field={field} issues={issues} onResourceChange={onResourceChange} />
        ))}
      </div>
      <details className="metadataOptionalGroup">
        <summary>Optional properties <span>{optionalFields.length}</span></summary>
        <div className="metadataFieldGrid">
          {optionalFields.map((field) => (
            <FieldEditor key={field.property} draft={draft} resource={resource} field={field} issues={issues} onResourceChange={onResourceChange} />
          ))}
        </div>
      </details>
    </div>
  );
}

function ResourceCollection({
  draft,
  type,
  resources,
  selectedIndex,
  issues,
  onSelect,
  onDraftChange
}: {
  draft: MetadataDraft;
  type: Exclude<ResourceKind, "catalog">;
  resources: Resource[];
  selectedIndex: number;
  issues: ValidationIssue[];
  onSelect: (index: number) => void;
  onDraftChange: (draft: MetadataDraft) => void;
}) {
  const selected = resources[Math.min(selectedIndex, Math.max(0, resources.length - 1))];
  return (
    <div className="metadataCollection">
      <div className="metadataCollectionHeader">
        <div>
          <p className="eyebrow">{schema[type].label}</p>
          <h3>{resourceCollectionLabel(type)} resources</h3>
        </div>
        <button type="button" className="primaryAction compactAction" onClick={() => onDraftChange(addResourceToDraft(draft, type))}>Add {resourceCollectionLabel(type)}</button>
      </div>
      <div className="metadataResourceTabs" role="tablist">
        {resources.map((resource, index) => (
          <button key={resource.id} type="button" className={index === selectedIndex ? "active" : ""} onClick={() => onSelect(index)}>
            {resource.label}
          </button>
        ))}
      </div>
      {selected ? (
        <>
          <ResourceForm draft={draft} resource={selected} issues={issues} onResourceChange={(resource) => onDraftChange(updateResourceInDraft(draft, resource))} />
          <div className="metadataDangerZone">
            <button type="button" className="ghostAction compactAction" disabled={resources.length <= 1} onClick={() => {
              onDraftChange(removeResourceFromDraft(draft, selected.id));
              onSelect(0);
            }}>
              Remove current {resourceCollectionLabel(type)}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function VocabularyPanel() {
  return (
    <div className="metadataVocabularyGrid">
      {Object.entries(vocabularies).map(([key, entries]) => (
        <section key={key}>
          <div className="metadataFieldHeader">
            <div>
              <strong>{key}</strong>
              <span>{entries.length} controlled values</span>
            </div>
          </div>
          <div className="metadataVocabularyList">
            {entries.map((entry) => (
              <span key={entry.uri}>
                <strong>{entry.label}</strong>
                <small>{entry.uri}</small>
              </span>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function MetadataDashboard() {
  const [draft, setDraft] = useState<MetadataDraft>(() => {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return createInitialDraft();
    try {
      return normalizeImportedDraft(JSON.parse(stored)) ?? createInitialDraft();
    } catch {
      return createInitialDraft();
    }
  });
  const [activeStep, setActiveStep] = useState<StepKey>("catalog");
  const [datasetIndex, setDatasetIndex] = useState(0);
  const [distributionIndex, setDistributionIndex] = useState(0);
  const [serviceIndex, setServiceIndex] = useState(0);
  const [agentIndex, setAgentIndex] = useState(0);
  const [contactIndex, setContactIndex] = useState(0);
  const validation = useMemo(() => validateDraft(draft), [draft]);
  const allIssues = [...validation.errors, ...validation.warnings];
  const progress = Math.round(((validation.mandatoryCompleteness * 0.72) + (validation.recommendedCompleteness * 0.28)) * 100);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(draft));
  }, [draft]);

  const setTouchedDraft = (nextDraft: MetadataDraft) => setDraft(touchDraft(nextDraft));
  const importJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const imported = normalizeImportedDraft(JSON.parse(await file.text()));
    if (imported) setDraft(imported);
    event.target.value = "";
  };

  return (
    <div className="metadataDashboard">
      <p className="muted">Local browser draft. These exports do not update the selected dataset or run its official DCAT validation. Use the publication metadata editor above for that workflow.</p>
      <div className="metadataDashboardHeader">
        <div>
          <p className="eyebrow">DCAT-AP 3.0.1</p>
          <h3>Metadata Dashboard</h3>
          <p className="muted">Manual metadata creation, validation and export. No AI features are used.</p>
        </div>
        <div className="metadataStats">
          <span><strong>{progress}%</strong>Complete</span>
          <span><strong>{validation.errors.length}</strong>Errors</span>
          <span><strong>{validation.warnings.length}</strong>Warnings</span>
        </div>
      </div>

      <div className="metadataProgress">
        <div className="progressTrack" aria-label="Metadata completeness"><div style={{ width: `${progress}%` }} /></div>
        <div className="metadataProgressMeta">
          <span>Mandatory {Math.round(validation.mandatoryCompleteness * 100)}%</span>
          <span>Recommended {Math.round(validation.recommendedCompleteness * 100)}%</span>
          <span>{validation.counts.datasets} datasets · {validation.counts.distributions} distributions · {validation.counts.dataServices} services</span>
        </div>
      </div>

      <div className="metadataShell">
        <nav className="metadataStepNav" aria-label="Metadata steps">
          {steps.map((step) => (
            <button key={step.id} type="button" className={activeStep === step.id ? "active" : ""} onClick={() => setActiveStep(step.id)}>
              <strong>{step.label}</strong>
              <span>{step.detail}</span>
            </button>
          ))}
        </nav>

        <div className="metadataEditor">
          {activeStep === "catalog" && (
            <ResourceForm draft={draft} resource={draft.catalog} issues={allIssues} onResourceChange={(resource) => setTouchedDraft({ ...draft, catalog: resource })} />
          )}

          {activeStep === "dataset" && (
            <ResourceCollection draft={draft} type="dataset" resources={draft.datasets} selectedIndex={datasetIndex} issues={allIssues} onSelect={setDatasetIndex} onDraftChange={setDraft} />
          )}

          {activeStep === "distribution" && (
            <ResourceCollection draft={draft} type="distribution" resources={draft.distributions} selectedIndex={distributionIndex} issues={allIssues} onSelect={setDistributionIndex} onDraftChange={setDraft} />
          )}

          {activeStep === "dataService" && (
            <ResourceCollection draft={draft} type="dataService" resources={draft.dataServices} selectedIndex={serviceIndex} issues={allIssues} onSelect={setServiceIndex} onDraftChange={setDraft} />
          )}

          {activeStep === "agents" && (
            <div className="metadataAgentGrid">
              <ResourceCollection draft={draft} type="agent" resources={draft.agents} selectedIndex={agentIndex} issues={allIssues} onSelect={setAgentIndex} onDraftChange={setDraft} />
              <ResourceCollection draft={draft} type="contactPoint" resources={draft.contactPoints} selectedIndex={contactIndex} issues={allIssues} onSelect={setContactIndex} onDraftChange={setDraft} />
            </div>
          )}

          {activeStep === "vocabularies" && <VocabularyPanel />}

          {activeStep === "review" && (
            <div className="metadataReview">
              <div className="metadataReviewGrid">
                <section>
                  <span className={`statusPill ${validation.valid ? "success" : "warning"}`}>{validation.valid ? "Local form checks passed" : "Local form issues"}</span>
                  <strong>{validation.valid ? "Draft export available; official validation not run" : "Fix form errors before draft export"}</strong>
                  <p className="muted">Export buttons are disabled while validation errors exist. Warnings remain visible for stewardship decisions.</p>
                </section>
                <section>
                  <strong>JSON model</strong>
                  <p className="muted">SODPUB draft format for later editing and re-import.</p>
                </section>
                <section>
                  <strong>JSON-LD and Turtle</strong>
                  <p className="muted">DCAT/W3C vocabulary context with Catalog to Dataset and Dataset to Distribution links.</p>
                </section>
              </div>
              <div className="metadataExportBar">
                <button type="button" className="primaryAction compactAction" disabled={!validation.valid} onClick={() => downloadText("sodpub-dcat-ap.jsonld", JSON.stringify(toJsonLd(draft), null, 2), "application/ld+json")}>Export JSON-LD</button>
                <button type="button" className="secondaryAction compactAction" disabled={!validation.valid} onClick={() => downloadText("sodpub-dcat-ap.ttl", toTurtle(draft), "text/turtle")}>Export Turtle</button>
                <button type="button" className="secondaryAction compactAction" onClick={() => downloadText("sodpub-metadata-draft.json", JSON.stringify(draft, null, 2), "application/json")}>Export JSON</button>
                <label className="metadataImportButton">
                  Import JSON
                  <input type="file" accept="application/json,.json" onChange={importJson} />
                </label>
                <button type="button" className="ghostAction compactAction" onClick={() => {
                  if (window.confirm("Reset all locally edited metadata?")) setDraft(createInitialDraft());
                }}>
                  Reset
                </button>
              </div>
              <div className="metadataIssueColumns">
                <section>
                  <h4>Errors</h4>
                  <IssueList issues={validation.errors} />
                </section>
                <section>
                  <h4>Warnings</h4>
                  <IssueList issues={validation.warnings} />
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
