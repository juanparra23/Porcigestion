import type { ReadinessRepository } from "../repository/contracts";
import { InfrastructureError } from "@/shared/errors";
export async function readiness(repository: ReadinessRepository) {
  if (!(await repository.ready()))
    throw new InfrastructureError(
      "El servicio requiere completar su configuración.",
    );
  return { status: "ok" };
}
