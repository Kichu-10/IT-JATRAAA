ALTER TABLE registrations RENAME TO registrations_status_legacy;

CREATE TABLE registrations (
  id TEXT PRIMARY KEY,
  registration_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL CHECK (length(email) <= 255),
  phone TEXT NOT NULL CHECK (length(phone) <= 20),
  school TEXT NOT NULL CHECK (length(school) BETWEEN 2 AND 150),
  grade TEXT NOT NULL CHECK (length(grade) BETWEEN 1 AND 80),
  address TEXT NOT NULL CHECK (length(address) BETWEEN 3 AND 250),
  event TEXT NOT NULL REFERENCES event_settings(event),
  event_option TEXT,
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
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'waitlisted', 'rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO registrations
SELECT id, registration_code, full_name, email, phone, school, grade, address, event,
  event_option, registration_fee, participation_type, team_name, team_size,
  team_leader_name, team_leader_email, team_leader_phone, team_members, experience,
  motivation, payment_reference, payment_proof, payment_proof_mime, payment_status,
  payment_verified_at,
  CASE WHEN status = 'confirmed' THEN 'approved' ELSE status END,
  created_at, updated_at
FROM registrations_status_legacy;

DROP TABLE registrations_status_legacy;

CREATE UNIQUE INDEX registrations_unique_email_event ON registrations (lower(email), event);
CREATE UNIQUE INDEX registrations_unique_payment_reference ON registrations (lower(payment_reference));
CREATE INDEX registrations_created_at_idx ON registrations (created_at DESC);
CREATE INDEX registrations_event_idx ON registrations (event);
