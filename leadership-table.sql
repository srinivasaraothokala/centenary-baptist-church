-- Run this in your Supabase SQL editor
-- Leadership table for Centenary Baptist Church

CREATE TABLE IF NOT EXISTS leadership (
  id           BIGSERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  role         TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'pastoral',  -- 'pastoral' | 'executive'
  bio          TEXT,
  image_url    TEXT,
  order_index  INTEGER DEFAULT 99,
  is_active    BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Seed with existing pastoral team data
INSERT INTO leadership (name, role, category, bio, order_index, is_active) VALUES
  ('Rev. B. Charles Theodore', 'Pastor',                             'pastoral', 'Rev. B. Charles Theodore faithfully serves as Pastor, supporting the church''s ministry and outreach across campuses.', 1, true),
  ('Rev. Dr. V. Satya Ranjan', 'Pastor',                             'pastoral', 'Serving alongside the pastoral team, Rev. Dr. V. Satya Ranjan ministers to the congregation with dedication and a heart for the people of God.', 2, true),
  ('Rev. Gutam Zechariah James', 'Associate Pastor',                 'pastoral', 'Rev. Gutam Zechariah James ministers with compassion and commitment, helping shepherd the congregation in their walk of faith.', 3, true),
  ('Rev. Dr. Vanguri Elia',    'Associate Pastor / Outreach Pastor', 'pastoral', 'Rev. Dr. Vanguri Elia has served as a pastor at BC Bholakpur for 25 years.', 4, true)
ON CONFLICT DO NOTHING;

-- Seed with existing executive committee data
INSERT INTO leadership (name, role, category, order_index, is_active) VALUES
  ('T. Yesurathnam',          'President',                                  'executive', 2, true),
  ('S. Ranjeet Kishore',      'Secretary',                                  'executive', 3, true),
  ('A. Joshua Samson',        'Treasurer',                                  'executive', 4, true),
  ('12 members (incl. 2 women)', 'Deacons',                                 'executive', 5, true),
  ('To be confirmed by church office', 'Vice-President / Asst. Secretary / Asst. Treasurer', 'executive', 6, true)
ON CONFLICT DO NOTHING;
