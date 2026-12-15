import { getRequest } from "@tanstack/react-start/server";

import type { D1Database } from "@/lib/d1-database";
import { createTursoDatabase } from "@/lib/turso-database";

type WorkerGlobals = typeof globalThis & {
  __itJatraaRequestEnvironments?: WeakMap<Request, unknown>;
  __itJatraaLocalD1Proxy?: Promise<{ env: unknown }>;
  __env__?: unknown;
};

let cachedTursoDatabase: { url: string; authToken: string; database: D1Database } | undefined;

function getRequestEnvironments() {
  const workerGlobals = globalThis as WorkerGlobals;
  if (!workerGlobals.__itJatraaRequestEnvironments) {
    workerGlobals.__itJatraaRequestEnvironments = new WeakMap<Request, unknown>();
  }
  return workerGlobals.__itJatraaRequestEnvironments;
}

export function attachRequestEnvironment(request: Request, environment: unknown) {
  getRequestEnvironments().set(request, environment);
}

export async function getAppEnvironmentValue(name: string) {
  const request = getRequest();
  const workerGlobals = globalThis as WorkerGlobals;
  let environment = getRequestEnvironments().get(request) ?? workerGlobals.__env__;
  if (!environment && isRecord(request)) {
    const runtime = request["runtime"];
    if (isRecord(runtime)) {
      const cloudflare = runtime["cloudflare"];
      if (isRecord(cloudflare)) environment = cloudflare["env"];
    }
  }
  if (!environment && import.meta.env.DEV) {
    environment = await getLocalDevelopmentEnvironment();
  }
  if (!isRecord(environment)) return undefined;
  const value = environment[name];
  return typeof value === "string" ? value : undefined;
}

async function getLocalDevelopmentEnvironment() {
  const workerGlobals = globalThis as WorkerGlobals;
  if (!workerGlobals.__itJatraaLocalD1Proxy) {
    workerGlobals.__itJatraaLocalD1Proxy = import("wrangler").then(({ getPlatformProxy }) =>
      getPlatformProxy({
        configPath: "wrangler.jsonc",
        persist: { path: ".wrangler/state/v3" },
      }),
    );
  }
  return (await workerGlobals.__itJatraaLocalD1Proxy).env;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isAppDatabase(value: unknown): value is D1Database {
  return isRecord(value) && typeof value["prepare"] === "function";
}

export async function requireAppDatabase() {
  const request = getRequest();
  const workerGlobals = globalThis as WorkerGlobals;
  let environment = getRequestEnvironments().get(request) ?? workerGlobals.__env__;
  if (!environment && isRecord(request)) {
    const runtime = request["runtime"];
    if (isRecord(runtime)) {
      const cloudflare = runtime["cloudflare"];
      if (isRecord(cloudflare)) environment = cloudflare["env"];
    }
  }
  if (isRecord(environment) && isAppDatabase(environment["SITE_CONTENT_DB"])) {
    return environment["SITE_CONTENT_DB"];
  }

  const tursoUrl = getProcessEnvironmentVariable("TURSO_DATABASE_URL")?.trim();
  const tursoAuthToken = getProcessEnvironmentVariable("TURSO_AUTH_TOKEN")?.trim();
  if (tursoUrl || tursoAuthToken) {
    if (!tursoUrl || !tursoAuthToken) {
      throw new Error("Set both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to use Turso.");
    }
    if (
      !cachedTursoDatabase ||
      cachedTursoDatabase.url !== tursoUrl ||
      cachedTursoDatabase.authToken !== tursoAuthToken
    ) {
      cachedTursoDatabase = {
        url: tursoUrl,
        authToken: tursoAuthToken,
        database: createTursoDatabase(tursoUrl, tursoAuthToken),
      };
    }
    return cachedTursoDatabase.database;
  }

  if (import.meta.env.DEV) {
    environment = await getLocalDevelopmentEnvironment();
    if (isRecord(environment) && isAppDatabase(environment["SITE_CONTENT_DB"])) {
      return environment["SITE_CONTENT_DB"];
    }
  }
  throw new Error(
    "App database is not configured. Bind SITE_CONTENT_DB on Cloudflare or set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.",
  );
}

function getProcessEnvironmentVariable(name: string) {
  const processLike = Reflect.get(globalThis, "process");
  if (!isRecord(processLike) || !isRecord(processLike["env"])) return undefined;
  const value = processLike["env"][name];
  return typeof value === "string" ? value : undefined;
}
