import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/backend/infrastructure/database/prisma";
import { getAreaSummary } from "@/backend/modules/lots/service/area-summary";
import { prismaAreaRepository } from "@/backend/modules/lots/repository/prisma/area-queries";
import type { Actor } from "@/backend/shared/domain/values";
// Only verified actors may reach this composition entry point.
export function obtenerResumenAreas(
  context: { usuario: Actor; granjaId: string },
  db: PrismaClient = prisma(),
) {
  return getAreaSummary(context, prismaAreaRepository(db));
}
