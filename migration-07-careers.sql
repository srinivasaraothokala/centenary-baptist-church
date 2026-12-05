-- Migration 07: Careers / Community Job Board
-- Creates the public.careers table and RLS read policy

CREATE TABLE IF NOT EXISTS public.careers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  company      TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'IT & Software',
  job_type     TEXT NOT NULL DEFAULT 'Full-Time',
  work_mode    TEXT NOT NULL DEFAULT 'On-site',
  location     TEXT NOT NULL DEFAULT 'Hyderabad / Secunderabad',
  experience   TEXT,
  salary_range TEXT,
  skills       TEXT,
  description  TEXT NOT NULL,
  referred_by  TEXT,
  apply_url    TEXT,
  apply_email  TEXT,
  apply_phone  TEXT,
  deadline     DATE,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_careers_is_active_created_at
  ON public.careers (is_active, created_at DESC);

ALTER TABLE IF EXISTS public.careers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active careers" ON public.careers;
CREATE POLICY "Public can read active careers"
  ON public.careers FOR SELECT TO public
  USING (is_active = true);
