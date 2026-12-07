import type { CreateAnimalDto } from "../dto/create-animal";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { BusinessRuleError } from "@/shared/errors";
import { today } from "@/shared/contracts/farm";
import { ensureCapacity } from "@/backend/modules/lots/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function registerAnimal(
  p: CreateAnimalDto,
  ctx: CommandExecution,
) {
  await ctx.repositories.corrals.require(p.corral_id);
  await ensureCapacity(ctx, p.corral_id, 1);
  if (p.born_on && p.born_on > today())
    throw new BusinessRuleError("El nacimiento no puede estar en el futuro.");
  return ctx.repositories.animals.create(p);
}

export function createAnimalsService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    createAnimal: bindOperation("animal", registerAnimal, dependencies),
    listAnimals: bindQuery(
      { collection: "animals", views: ["animals"] },
      queries,
    ),
  };
}
