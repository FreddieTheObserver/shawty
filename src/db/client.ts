import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

export function createPrismaClient(databaseUrl: string): PrismaClient {
  const adapter = new PrismaPg(
    { connectionString: databaseUrl },
    {
      onPoolError: (error) => {
        console.error("Unexpected error on idle postgres client", error);
      },
    },
  );
  return new PrismaClient({ adapter });
}
