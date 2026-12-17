CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS sodpub_frontend_user_statistics (
  event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  event_category TEXT NOT NULL,
  event_action TEXT,
  event_label TEXT,
  job_id TEXT,
  route_path TEXT,
  element_id TEXT,
  element_text TEXT,
  duration_ms INTEGER CHECK (duration_ms IS NULL OR duration_ms >= 0),
  viewport_width INTEGER CHECK (viewport_width IS NULL OR viewport_width >= 0),
  viewport_height INTEGER CHECK (viewport_height IS NULL OR viewport_height >= 0),
  device_type TEXT NOT NULL DEFAULT 'unknown' CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'unknown')),
  user_agent TEXT,
  click_x INTEGER,
  click_y INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_session_id ON sodpub_frontend_user_statistics(session_id);
CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_event_name ON sodpub_frontend_user_statistics(event_name);
CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_device_type ON sodpub_frontend_user_statistics(device_type);
CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_job_id ON sodpub_frontend_user_statistics(job_id);
CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_created_at ON sodpub_frontend_user_statistics(created_at);
