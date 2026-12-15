import { spawnSync } from "node:child_process";
import process from "node:process";
if (process.env["VERCEL_ENV"] === "production") {
  const migration = spawnSync(process.execPath, ["scripts/migrate-turso.mjs"], {
    stdio: "inherit",
  });
  if (migration.error) throw migration.error;
  if (migration.status !== 0) {
    throw new Error(`Turso migration failed with exit code ${migration.status ?? "unknown"}.`);
  }
}

const build = spawnSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
  stdio: "inherit",
});
if (build.error) throw build.error;
if (build.status !== 0) {
  throw new Error(`Vercel build failed with exit code ${build.status ?? "unknown"}.`);
}
