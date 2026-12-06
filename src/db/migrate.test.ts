import { randomBytes } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "./migrate.js";
import { createPool, type Pool } from "./pool.js";

const baseUrl = process.env["TEST_DATABASE_URL"];

describe.skipIf(!baseUrl)("runMigrations", () => {
  const schema = `test_${randomBytes(6).toString("hex")}`;
  let admin: Pool;
  let pool: Pool;
  let dir: string;

  beforeAll(async () => {
    admin = createPool(baseUrl!);
    await admin.query(`CREATE SCHEMA ${schema}`);
    // Isolate everything the runner creates, including schema_migrations, in a throwaway schema.
    const url = new URL(baseUrl!);
    url.searchParams.set("options", `-c search_path=${schema}`);
    pool = createPool(url.toString());
    dir = await mkdtemp(path.join(tmpdir(), "migrations-"));
  });

  afterAll(async () => {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
    await rm(dir, { recursive: true, force: true });
  });

  it("applies pending files in name order and records them", async () => {
    await writeFile(path.join(dir, "002_second.sql"), "ALTER TABLE a ADD COLUMN n int;");
    await writeFile(path.join(dir, "001_first.sql"), "CREATE TABLE a (id int);");
    expect(await runMigrations(pool, dir)).toEqual(["001_first.sql", "002_second.sql"]);
    const { rows } = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'a' ORDER BY ordinal_position", [schema]);
    expect(rows.map((r) => r.column_name)).toEqual(["id", "n"]);
  });

  it("skips files that were already applied", async () => {
    expect(await runMigrations(pool, dir)).toEqual([]);
  });

  it("rolls back a failing migration and does not record it", async () => {
    await writeFile(path.join(dir, "003_bad.sql"), "CREATE TABLE b (id int); SELECT * FROM missing_table;");
    await expect(runMigrations(pool, dir)).rejects.toThrow(/003_bad\.sql/);
    const { rows } = await pool.query("SELECT to_regclass($1) AS t", [`${schema}.b`]);
    expect(rows[0].t).toBeNull();
    const recorded = await pool.query("SELECT name FROM schema_migrations WHERE name = '003_bad.sql'");
    expect(recorded.rowCount).toBe(0);
  });
});
