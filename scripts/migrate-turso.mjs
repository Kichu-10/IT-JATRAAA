import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before applying the Turso schema.");
}

const client = createClient({ url, authToken });

async function migrateComboDiscountSettings() {
  const { rows: tables } = await client.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'combo_package_settings'",
  );
  if (tables.length === 0) return;

  const { rows } = await client.execute("PRAGMA table_info(combo_package_settings)");
  const columns = new Set(rows.map((row) => String(row.name)));
  if (columns.has("discount_amount")) return;

  await client.execute(`
    ALTER TABLE combo_package_settings
    ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 200
    CHECK (discount_amount IN (200, 300, 400, 500, 600, 700))
  `);
  await client.execute(`
    UPDATE combo_package_settings
    SET discount_amount = CASE package_key
      WHEN 'gaming' THEN 200
      WHEN 'tech' THEN 500
      WHEN 'all_in_one' THEN 400
    END
  `);
}

async function migrateRegistrationStatus() {
  const { rows } = await client.execute(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'registrations'",
  );
  const schema = String(rows[0]?.sql ?? "");
  if (!schema.includes("'confirmed'")) return;

  const transaction = await client.transaction("write");
  try {
    await transaction.execute(`
      CREATE TABLE registrations_status_migrating (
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
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'waitlisted', 'rejected')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        team_logo BLOB,
        team_logo_mime TEXT,
        CHECK (
          (participation_type = 'individual' AND team_size = 1 AND team_name IS NULL AND team_leader_name IS NULL)
          OR
          (participation_type = 'team' AND team_size BETWEEN 2 AND 10 AND team_name IS NOT NULL AND team_leader_name IS NOT NULL AND team_leader_email IS NOT NULL AND team_leader_phone IS NOT NULL)
        )
      )
    `);
    await transaction.execute(`
      INSERT INTO registrations_status_migrating (
        id, registration_code, full_name, email, phone, school, grade, address, event,
        event_option, registration_fee, participation_type, team_name, team_size,
        team_leader_name, team_leader_email, team_leader_phone, team_members, experience,
        motivation, payment_reference, payment_proof, payment_proof_mime, payment_status,
        payment_verified_at, status, created_at, updated_at, team_logo, team_logo_mime
      )
      SELECT
        id, registration_code, full_name, email, phone, school, grade, address, event,
        event_option, registration_fee, participation_type, team_name, team_size,
        team_leader_name, team_leader_email, team_leader_phone, team_members, experience,
        motivation, payment_reference, payment_proof, payment_proof_mime, payment_status,
        payment_verified_at,
        CASE WHEN status = 'confirmed' THEN 'approved' ELSE status END,
        created_at, updated_at, team_logo, team_logo_mime
      FROM registrations
    `);
    await transaction.execute("DROP TABLE registrations");
    await transaction.execute(
      "ALTER TABLE registrations_status_migrating RENAME TO registrations",
    );
    await transaction.execute(
      "CREATE UNIQUE INDEX registrations_unique_email_event ON registrations (lower(email), event)",
    );
    await transaction.execute(
      "CREATE UNIQUE INDEX registrations_unique_payment_reference ON registrations (lower(payment_reference))",
    );
    await transaction.execute(
      "CREATE INDEX registrations_created_at_idx ON registrations (created_at DESC)",
    );
    await transaction.execute("CREATE INDEX registrations_event_idx ON registrations (event)");
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

try {
  await migrateComboDiscountSettings();
  const schema = await readFile(new URL("../turso/schema.sql", import.meta.url), "utf8");
  await client.executeMultiple(schema);
  await migrateRegistrationStatus();

  for (const table of ["registrations", "combo_registrations"]) {
    const { rows } = await client.execute(`PRAGMA table_info(${table})`);
    const columns = new Set(rows.map((row) => String(row.name)));
    if (!columns.has("team_logo")) {
      await client.execute(`ALTER TABLE ${table} ADD COLUMN team_logo BLOB`);
    }
    if (!columns.has("team_logo_mime")) {
      await client.execute(`ALTER TABLE ${table} ADD COLUMN team_logo_mime TEXT`);
    }
  }
  console.log("Turso schema applied successfully.");
} finally {
  client.close();
}
