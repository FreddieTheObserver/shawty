import pg from "pg";

export type Pool = pg.Pool;

export function createPool(databaseUrl: string): Pool {
  const pool = new pg.Pool({ connectionString: databaseUrl });
  // An idle client erroring (for example on a server restart) would otherwise crash the process.
  pool.on("error", (error) => {
    console.error("Unexpected error on idle postgres client", error);
  });
  return pool;
}
