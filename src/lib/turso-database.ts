import { createClient, type InValue } from "@libsql/client";

import type { D1Database, D1Statement, D1Value } from "@/lib/d1-database";

class TursoStatement implements D1Statement {
  private values: InValue[] = [];

  constructor(
    private readonly client: TursoExecutor,
    private readonly query: string,
  ) {}

  bind(...values: D1Value[]) {
    this.values = values.map(toInValue);
    return this;
  }

  async first<T>() {
    const row = (await this.execute()).rows[0];
    return row ? (row as unknown as T) : null;
  }

  async all<T>() {
    const { rows } = await this.execute();
    return { results: rows as unknown as T[] };
  }

  run() {
    return this.execute();
  }

  private execute() {
    return this.client.execute({ sql: this.query, args: this.values });
  }
}

function toInValue(value: D1Value): InValue {
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  return value;
}

export function createTursoDatabase(url: string, authToken: string): D1Database {
  const client = createClient({ url, authToken });
  return createTursoDatabaseAdapter(client);
}

export function createTursoDatabaseAdapter(client: TursoExecutor): D1Database {
  return {
    prepare(query) {
      return new TursoStatement(client, query);
    },
  };
}

type TursoExecutor = {
  execute(statement: { sql: string; args: InValue[] }): Promise<{ rows: unknown[] }>;
};
