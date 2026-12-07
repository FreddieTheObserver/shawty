import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Not env(), which throws when unset and would break `prisma generate` on a fresh clone or in CI.
    url: process.env["DATABASE_URL"] ?? "",
  },
});
