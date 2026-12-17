CREATE TABLE IF NOT EXISTS sodpub_job (
  job_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  original_file_name TEXT NOT NULL,
  output_dir TEXT NOT NULL,
  package_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sodpub_artifact (
  artifact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id TEXT NOT NULL REFERENCES sodpub_job(job_id) ON DELETE CASCADE,
  artifact_type TEXT NOT NULL,
  relative_path TEXT NOT NULL,
  media_type TEXT,
  sha256 TEXT,
  size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sodpub_review_decision (
  decision_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id TEXT NOT NULL REFERENCES sodpub_job(job_id) ON DELETE CASCADE,
  suggestion_id TEXT NOT NULL,
  accepted BOOLEAN NOT NULL,
  rationale TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(job_id, suggestion_id)
);

CREATE INDEX IF NOT EXISTS idx_sodpub_artifact_job_id ON sodpub_artifact(job_id);
CREATE INDEX IF NOT EXISTS idx_sodpub_review_job_id ON sodpub_review_decision(job_id);
