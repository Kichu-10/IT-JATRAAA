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
  console.log("Turso schema applied successfully.");
} finally {
  client.close();
}
