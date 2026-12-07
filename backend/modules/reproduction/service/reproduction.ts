import type { RecordHeatDto } from "../dto/record-heat";
import type { RecordServiceDto } from "../dto/record-service";
import type { RecordDiagnosisDto } from "../dto/record-diagnosis";
import type { RecordFailureDto } from "../dto/record-failure";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { addDays } from "@/shared/contracts/farm";
import { assertFemale, assertActive } from "@/backend/modules/animals/public";
import { recordEvent } from "@/backend/modules/records/public";
import {
  assertService,
  assertDiagnosis,
} from "@/backend/modules/reproduction/domain/rules";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function recordService(
  p: RecordServiceDto,
  ctx: CommandExecution,
) {
  const animal = await ctx.repositories.animals.require(p.animal_id);
  assertFemale(animal);
  assertService(animal, p.date, p.check_date);
  await recordEvent(ctx, "service", p, p, animal);
  await ctx.repositories.animals.setStatus(animal.id, "Servida");
  await ctx.repositories.calendar.create({
    title: `Control de gestación · ${animal.tag}`,
    kind: "Control de gestación",
    due_date: p.check_date,
    animal_id: animal.id,
    lot_id: null,
  });
  await ctx.repositories.calendar.create({
    title: `Parto probable · ${animal.tag}`,
    kind: "Parto",
    due_date: addDays(p.date, ctx.farm.gestation_days),
    animal_id: animal.id,
    lot_id: null,
  });
  return ctx.eventId;
}
export async function recordDiagnosis(
  p: RecordDiagnosisDto,
  ctx: CommandExecution,
) {
  const animal = await ctx.repositories.animals.require(p.animal_id);
  assertFemale(animal);
  assertDiagnosis(animal);
  await recordEvent(ctx, "diagnosis", p, p, animal);
  await ctx.repositories.animals.setStatus(
    animal.id,
    p.result === "Positivo" ? "Gestante" : "Activo",
  );
  await ctx.repositories.calendar.completeForAnimal(
    animal.id,
    p.result === "Negativo"
      ? ["Control de gestación", "Parto"]
      : ["Control de gestación"],
  );
  return ctx.eventId;
}
export async function recordFailure(
  p: RecordFailureDto,
  ctx: CommandExecution,
) {
  const animal = await ctx.repositories.animals.require(p.animal_id);
  assertActive(animal);
  await recordEvent(ctx, "failure", p, p, animal);
  await ctx.repositories.animals.setStatus(
    animal.id,
    ["Muerte", "Descarte"].includes(p.cause) ? p.cause : "Activo",
  );
  await ctx.repositories.calendar.completeForAnimal(animal.id);
  return ctx.eventId;
}
export async function recordHeat(p: RecordHeatDto, ctx: CommandExecution) {
  const animal = await ctx.repositories.animals.require(p.animal_id);
  assertFemale(animal);
  await recordEvent(ctx, "heat", p, p, animal);
  if (p.next_date)
    await ctx.repositories.calendar.create({
      title: `Celo proyectado · ${animal.tag}`,
      kind: "Reproducción",
      due_date: p.next_date,
      animal_id: animal.id,
      lot_id: null,
    });
  return ctx.eventId;
}

export function createReproductionService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    recordHeat: bindOperation("heat", recordHeat, dependencies),
    recordService: bindOperation("service", recordService, dependencies),
    recordDiagnosis: bindOperation("diagnosis", recordDiagnosis, dependencies),
    recordFailure: bindOperation("failure", recordFailure, dependencies),
    listReproduction: bindQuery(
      {
        collection: "events",
        views: ["reproduction"],
        kinds: ["heat", "service", "diagnosis", "failure"],
      },
      queries,
    ),
  };
}
