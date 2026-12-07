import { describe, expect, it } from "vitest";
import { createPrismaClient } from "./client.js";

const databaseUrl = process.env["TEST_DATABASE_URL"];

describe.skipIf(!databaseUrl)("createPrismaClient", () => {
  it("queries postgres through the adapter", async () => {
    const prisma = createPrismaClient(databaseUrl!);
    try {
      expect(await prisma.$queryRaw`SELECT 1 AS ok`).toEqual([{ ok: 1 }]);
    } finally {
      await prisma.$disconnect();
    }
  });
});
