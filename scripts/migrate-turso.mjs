import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before applying the Turso schema.");
}

const client = createClient({ url, authToken });

try {
  const schema = await readFile(new URL("../turso/schema.sql", import.meta.url), "utf8");
  await client.executeMultiple(schema);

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
