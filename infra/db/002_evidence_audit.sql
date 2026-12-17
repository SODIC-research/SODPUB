CREATE TABLE IF NOT EXISTS sodpub_evidence_artifact (
  artifact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES sodpub_job(job_id) ON DELETE CASCADE,
  relative_path TEXT NOT NULL,
  artifact_type TEXT NOT NULL,
  sha256 TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(job_id, relative_path)
);

CREATE TABLE IF NOT EXISTS sodpub_review_decision (
  decision_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES sodpub_job(job_id) ON DELETE CASCADE,
  suggestion_id TEXT NOT NULL,
  accepted BOOLEAN NOT NULL,
  rationale TEXT,
  reviewer_role TEXT DEFAULT 'data-steward',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sodpub_evidence_artifact_job_id ON sodpub_evidence_artifact(job_id);
CREATE INDEX IF NOT EXISTS idx_sodpub_review_decision_job_id ON sodpub_review_decision(job_id);
