import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { recordTreatmentDto } from "../dto/record-treatment";
export const recordTreatment = operationController(
  recordTreatmentDto,
  services.health.recordTreatment,
  identity,
);
export const listHealth = listController(services.health.listHealth, identity);
