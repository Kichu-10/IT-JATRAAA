import { describe, expect, it, vi } from "vitest";

import { createTursoDatabaseAdapter } from "@/lib/turso-database";

describe("Turso database adapter", () => {
  it("maps prepared statements and BLOB values to libSQL calls", async () => {
    const execute = vi.fn(async ({ sql }: { sql: string; args: unknown[] }) => ({
      rows: sql.startsWith("SELECT") ? [{ id: "registration-1" }] : [],
    }));
    const database = createTursoDatabaseAdapter({ execute });

    const row = await database
      .prepare("SELECT id FROM registrations WHERE id = ?")
      .bind("registration-1")
      .first<{ id: string }>();
    expect(row).toEqual({ id: "registration-1" });

    const proof = new Uint8Array([1, 2, 255]);
    await database
      .prepare("INSERT INTO registrations (payment_proof) VALUES (?)")
      .bind(proof)
      .run();

    expect(execute).toHaveBeenNthCalledWith(1, {
      sql: "SELECT id FROM registrations WHERE id = ?",
      args: ["registration-1"],
    });
    expect(execute).toHaveBeenNthCalledWith(2, {
      sql: "INSERT INTO registrations (payment_proof) VALUES (?)",
      args: [expect.any(Uint8Array)],
    });
    expect(Array.from(execute.mock.calls[1]![0].args[0] as Uint8Array)).toEqual([1, 2, 255]);
  });
});
