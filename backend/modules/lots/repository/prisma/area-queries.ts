import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import type { AreaSummaryRepository } from "@/backend/modules/lots/service/area-summary";
export function prismaAreaRepository(db: PrismaClient): AreaSummaryRepository {
  return {
    async membership(granjaId, usuarioId) {
      const miembro = await db.miembroGranja.findUnique({
        where: { granjaId_usuarioId: { granjaId, usuarioId }, activo: true },
        select: {
          rol: true,
          permisos: true,
          granja: { select: { propietarioId: true } },
        },
      });
      return miembro
        ? {
            role: miembro.rol,
            permissions: miembro.permisos,
            ownerId: miembro.granja.propietarioId,
          }
        : null;
    },
    async summaries(granjaId) {
      const areas = await db.area.findMany({
        where: { granjaId },
        orderBy: { nombre: "asc" },
      });
      const corrales = await db.corral.findMany({
        where: { granjaId },
        orderBy: { codigo: "asc" },
      });
      const lotes = await db.lote.findMany({
        where: { granjaId, estado: "ABIERTO" },
        select: {
          id: true,
          codigo: true,
          corralId: true,
          cantidadActual: true,
        },
      });
      const porCorral = new Map(lotes.map((lote) => [lote.corralId, lote]));
      return areas.map((area) => {
        const ubicaciones = corrales
          .filter((c) => c.areaId === area.id)
          .map((corral) => {
            const lote = porCorral.get(corral.id);
            return {
              id: corral.id,
              codigo: corral.codigo,
              capacidad: corral.capacidad,
              activo: corral.activo,
              lote: lote
                ? {
                    id: lote.id,
                    codigo: lote.codigo,
                    cantidadActual: lote.cantidadActual,
                  }
                : null,
            };
          });
        return {
          id: area.id,
          codigo: area.codigo,
          nombre: area.nombre,
          etapa: area.etapa,
          cantidadAnimales: ubicaciones.reduce(
            (total, c) => total + (c.lote?.cantidadActual || 0),
            0,
          ),
          corrales: ubicaciones,
        };
      });
    },
  };
}
