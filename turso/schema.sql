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
  team_logo BLOB,
  team_logo_mime TEXT,
  team_members TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(team_members)),
  experience TEXT,
  motivation TEXT,
  payment_reference TEXT NOT NULL CHECK (length(payment_reference) BETWEEN 4 AND 100),
  payment_proof BLOB NOT NULL CHECK (length(payment_proof) BETWEEN 1 AND 1000000),
  payment_proof_mime TEXT NOT NULL CHECK (payment_proof_mime IN ('image/jpeg', 'image/png', 'image/webp')),
  payment_status TEXT NOT NULL DEFAULT 'submitted' CHECK (payment_status IN ('submitted', 'verified', 'rejected')),
  payment_verified_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'waitlisted', 'rejected')),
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

CREATE TABLE IF NOT EXISTS combo_package_settings (
  package_key TEXT PRIMARY KEY CHECK (package_key IN ('gaming', 'tech', 'all_in_one')),
  is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
  discounted_price INTEGER NOT NULL CHECK (
    (package_key = 'gaming' AND discounted_price = 2000)
    OR (package_key = 'tech' AND discounted_price IN (3500, 3750))
    OR (package_key = 'all_in_one' AND discounted_price = 5800)
  ),
  discount_amount INTEGER NOT NULL DEFAULT 200 CHECK (discount_amount IN (200, 300, 400, 500, 600, 700))
);

INSERT OR IGNORE INTO combo_package_settings (package_key, is_enabled, discounted_price, discount_amount) VALUES
  ('gaming', 1, 2000, 200),
  ('tech', 1, 3500, 500),
  ('all_in_one', 1, 5800, 400);

CREATE TABLE IF NOT EXISTS combo_registrations (
  id TEXT PRIMARY KEY,
  registration_code TEXT NOT NULL UNIQUE,
  package_key TEXT NOT NULL REFERENCES combo_package_settings(package_key),
  full_name TEXT NOT NULL CHECK (length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL CHECK (length(email) <= 255),
  phone TEXT NOT NULL CHECK (length(phone) <= 20),
  school TEXT NOT NULL CHECK (length(school) BETWEEN 2 AND 150),
  grade TEXT NOT NULL,
  address TEXT NOT NULL CHECK (length(address) BETWEEN 3 AND 250),
  selected_competitions TEXT NOT NULL CHECK (json_valid(selected_competitions)),
  original_price INTEGER NOT NULL CHECK (original_price >= 0),
  discounted_price INTEGER NOT NULL CHECK (discounted_price >= 0),
  savings INTEGER NOT NULL CHECK (savings = original_price - discounted_price),
  freefire_category TEXT CHECK (freefire_category IN ('freefire_br', 'freefire_cs')),
  team_name TEXT NOT NULL,
  team_size INTEGER NOT NULL CHECK (team_size BETWEEN 2 AND 10),
  team_leader_name TEXT NOT NULL,
  team_leader_email TEXT NOT NULL,
  team_leader_phone TEXT NOT NULL,
  team_leader_freefire_uid TEXT,
  team_leader_pubg_uid TEXT,
  team_logo BLOB,
  team_logo_mime TEXT,
  team_members TEXT NOT NULL CHECK (json_valid(team_members)),
  experience TEXT,
  motivation TEXT,
  payment_reference TEXT NOT NULL CHECK (length(payment_reference) BETWEEN 4 AND 100),
  payment_proof BLOB NOT NULL CHECK (length(payment_proof) BETWEEN 1 AND 1000000),
  payment_proof_mime TEXT NOT NULL CHECK (payment_proof_mime IN ('image/jpeg', 'image/png', 'image/webp')),
  payment_status TEXT NOT NULL DEFAULT 'submitted' CHECK (payment_status IN ('submitted', 'verified', 'rejected')),
  payment_verified_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'waitlisted', 'rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS combo_registrations_unique_payment_reference
  ON combo_registrations (lower(payment_reference));
CREATE INDEX IF NOT EXISTS combo_registrations_created_at_idx
  ON combo_registrations (created_at DESC);
CREATE INDEX IF NOT EXISTS combo_registrations_package_idx
  ON combo_registrations (package_key);

CREATE TABLE IF NOT EXISTS registration_event_claims (
  id TEXT PRIMARY KEY,
  registration_code TEXT NOT NULL,
  email TEXT NOT NULL,
  event TEXT NOT NULL REFERENCES event_settings(event),
  registration_type TEXT NOT NULL CHECK (registration_type IN ('individual', 'combo'))
);
CREATE UNIQUE INDEX IF NOT EXISTS registration_event_claims_unique_email_event
  ON registration_event_claims (lower(email), event);

INSERT OR IGNORE INTO registration_event_claims (id, registration_code, email, event, registration_type)
SELECT id || ':' || event, registration_code, email, event, 'individual'
FROM registrations;

CREATE TABLE IF NOT EXISTS registration_payment_reference_claims (
  registration_code TEXT PRIMARY KEY,
  payment_reference TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS registration_payment_reference_claims_unique_reference
  ON registration_payment_reference_claims (lower(payment_reference));

INSERT OR IGNORE INTO registration_payment_reference_claims (registration_code, payment_reference)
SELECT registration_code, payment_reference FROM registrations;

CREATE TRIGGER IF NOT EXISTS registrations_cleanup_claims_after_delete
AFTER DELETE ON registrations
BEGIN
  DELETE FROM registration_event_claims WHERE registration_code = OLD.registration_code;
  DELETE FROM registration_payment_reference_claims WHERE registration_code = OLD.registration_code;
END;

CREATE TRIGGER IF NOT EXISTS combo_registrations_cleanup_claims_after_delete
AFTER DELETE ON combo_registrations
BEGIN
  DELETE FROM registration_event_claims WHERE registration_code = OLD.registration_code;
  DELETE FROM registration_payment_reference_claims WHERE registration_code = OLD.registration_code;
END;
