import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const runtime = globalThis as unknown as { porciPrisma?: PrismaClient };

// This is a server-only, privileged client. Verify identity and farm membership
// before every use. Never expose it through a browser import or an unguarded API.
export function prisma(): PrismaClient {
  if (!process.env.DATABASE_URL)
    throw new Error("Falta configurar DATABASE_URL.");
  return (runtime.porciPrisma ??= new PrismaClient({
    adapter: new PrismaPg(
      {
        connectionString: process.env.DATABASE_URL,
        max: 5,
        connectionTimeoutMillis: 12000,
        idleTimeoutMillis: 20000,
      },
      { schema: "porcigestion" },
    ),
  }));
}
