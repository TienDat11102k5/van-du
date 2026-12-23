-- Vân Du — PostgreSQL 16 schema blueprint
-- Compatible with backend-go repositories and Next.js domain contracts.

CREATE TABLE IF NOT EXISTS destinations (
  slug             TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  province         TEXT NOT NULL,
  region           TEXT NOT NULL CHECK (region IN ('tay-bac', 'mien-trung', 'cao-nguyen', 'bien-dao')),
  region_label     TEXT NOT NULL,
  difficulty       TEXT NOT NULL CHECK (difficulty IN ('thu-thai', 'vua-suc', 'kham-pha')),
  difficulty_label TEXT NOT NULL,
  image            TEXT NOT NULL,
  image_aspect     TEXT NOT NULL CHECK (image_aspect IN ('landscape', 'portrait')),
  coordinates      TEXT NOT NULL,
  elevation        TEXT NOT NULL,
  best_season      TEXT NOT NULL,
  duration_days    INTEGER NOT NULL CHECK (duration_days > 0),
  price_from_vnd   INTEGER NOT NULL CHECK (price_from_vnd >= 0),
  tagline          TEXT NOT NULL,
  summary          TEXT NOT NULL,
  editorial_note   TEXT NOT NULL,
  highlights       TEXT[] NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_destinations_region_difficulty
  ON destinations (region, difficulty);

CREATE TABLE IF NOT EXISTS itinerary_days (
  id               BIGSERIAL PRIMARY KEY,
  destination_slug TEXT NOT NULL REFERENCES destinations (slug) ON DELETE CASCADE,
  day              INTEGER NOT NULL CHECK (day > 0),
  title            TEXT NOT NULL,
  summary          TEXT NOT NULL,
  highlight        TEXT NOT NULL,
  UNIQUE (destination_slug, day)
);

CREATE TABLE IF NOT EXISTS travel_inquiries (
  id               UUID PRIMARY KEY,
  reference_code   TEXT NOT NULL UNIQUE,
  full_name        TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  email            TEXT NOT NULL,
  phone            TEXT NOT NULL,
  destination_slug TEXT NOT NULL REFERENCES destinations (slug) ON DELETE RESTRICT,
  preferred_month  TEXT NOT NULL,
  travelers        INTEGER NOT NULL CHECK (travelers BETWEEN 1 AND 12),
  note             TEXT CHECK (note IS NULL OR char_length(note) <= 600),
  status           TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'confirmed')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_travel_inquiries_status_created_at
  ON travel_inquiries (status, created_at DESC);
