CREATE TABLE IF NOT EXISTS sodpub_jobs (
  job_id uuid PRIMARY KEY,
  status text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  original_file_name text NOT NULL,
  output_dir text NOT NULL,
  package_path text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS sodpub_audit_events (
  event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid,
  event_type text NOT NULL,
  event_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sodpub_audit_events_job_id_idx
  ON sodpub_audit_events (job_id, created_at);

ALTER TABLE sodpub_audit_events ADD COLUMN IF NOT EXISTS scope_id text;

-- This receipt and its projected job/event/review changes commit together.
-- Replaying a committed delivery must not create another event or review update.
CREATE TABLE IF NOT EXISTS sodpub_audit_deliveries (
  delivery_id uuid PRIMARY KEY,
  store_id uuid NOT NULL,
  source_sequence bigint NOT NULL,
  content_sha256 char(64) NOT NULL,
  record_kind text NOT NULL,
  recorded_at timestamptz NOT NULL,
  delivered_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, source_sequence)
);

CREATE TABLE IF NOT EXISTS sodpub_review_decisions (
  job_id uuid NOT NULL,
  suggestion_id text NOT NULL,
  accepted boolean NOT NULL,
  rationale text,
  new_value text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job_id, suggestion_id)
);

-- Existing rows remain unknown; do not retroactively label them human-reviewed.
ALTER TABLE sodpub_review_decisions ADD COLUMN IF NOT EXISTS decision_origin text;
