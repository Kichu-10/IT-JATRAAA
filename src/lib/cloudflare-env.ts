import { getRequest } from "@tanstack/react-start/server";

import type { D1Database } from "@/lib/d1-database";

type WorkerGlobals = typeof globalThis & {
  __itJatraaRequestEnvironments?: WeakMap<Request, unknown>;
  __itJatraaLocalD1Proxy?: Promise<{ env: unknown }>;
  __env__?: unknown;
};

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
  if (!environment && import.meta.env.DEV) {
    environment = await getLocalDevelopmentEnvironment();
  }
  if (!isRecord(environment) || !isAppDatabase(environment["SITE_CONTENT_DB"])) {
    throw new Error("Cloudflare D1 binding SITE_CONTENT_DB is not configured for this Worker.");
  }
  return environment["SITE_CONTENT_DB"];
}
