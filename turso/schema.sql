CREATE TABLE IF NOT EXISTS site_content (
  id TEXT PRIMARY KEY CHECK (id = 'site'),
  content_json TEXT NOT NULL CHECK (json_valid(content_json)),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_settings (
  event TEXT PRIMARY KEY CHECK (event IN ('hackathon', 'freefire', 'pubg', 'efootball', 'robotics')),
  is_open INTEGER NOT NULL DEFAULT 1 CHECK (is_open IN (0, 1)),
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO event_settings (event, is_open, updated_at) VALUES
  ('hackathon', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('freefire', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('pubg', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('efootball', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('robotics', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

CREATE TABLE IF NOT EXISTS registrations (
  id TEXT PRIMARY KEY,
  registration_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL CHECK (length(email) <= 255),
  phone TEXT NOT NULL CHECK (length(phone) <= 20),
  school TEXT NOT NULL CHECK (length(school) BETWEEN 2 AND 150),
  grade TEXT NOT NULL CHECK (length(grade) BETWEEN 1 AND 80),
  address TEXT NOT NULL CHECK (length(address) BETWEEN 3 AND 250),
  event TEXT NOT NULL REFERENCES event_settings(event),
  event_option TEXT CHECK (
    event_option IS NULL
    OR (event = 'freefire' AND event_option IN ('freefire_br', 'freefire_cs'))
    OR (event = 'robotics' AND event_option IN ('robo_battle', 'robo_race'))
  ),
  registration_fee INTEGER NOT NULL CHECK (registration_fee >= 0),
  participation_type TEXT NOT NULL CHECK (participation_type IN ('individual', 'team')),
  team_name TEXT,
  team_size INTEGER NOT NULL DEFAULT 1 CHECK (team_size BETWEEN 1 AND 10),
  team_leader_name TEXT,
  team_leader_email TEXT,
  team_leader_phone TEXT,
  team_members TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(team_members)),
  experience TEXT,
  motivation TEXT,
  payment_reference TEXT NOT NULL CHECK (length(payment_reference) BETWEEN 4 AND 100),
  payment_proof BLOB NOT NULL CHECK (length(payment_proof) BETWEEN 1 AND 1000000),
  payment_proof_mime TEXT NOT NULL CHECK (payment_proof_mime IN ('image/jpeg', 'image/png', 'image/webp')),
  payment_status TEXT NOT NULL DEFAULT 'submitted' CHECK (payment_status IN ('submitted', 'verified', 'rejected')),
  payment_verified_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'waitlisted', 'rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (participation_type = 'individual' AND team_size = 1 AND team_name IS NULL AND team_leader_name IS NULL)
    OR
    (participation_type = 'team' AND team_size BETWEEN 2 AND 10 AND team_name IS NOT NULL AND team_leader_name IS NOT NULL AND team_leader_email IS NOT NULL AND team_leader_phone IS NOT NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS registrations_unique_email_event
  ON registrations (lower(email), event);
CREATE UNIQUE INDEX IF NOT EXISTS registrations_unique_payment_reference
  ON registrations (lower(payment_reference));
CREATE INDEX IF NOT EXISTS registrations_created_at_idx ON registrations (created_at DESC);
CREATE INDEX IF NOT EXISTS registrations_event_idx ON registrations (event);
