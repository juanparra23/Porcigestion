import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { recordHeatDto } from "../dto/record-heat";
import { recordServiceDto } from "../dto/record-service";
import { recordDiagnosisDto } from "../dto/record-diagnosis";
import { recordFailureDto } from "../dto/record-failure";
export const recordHeat = operationController(
  recordHeatDto,
  services.reproduction.recordHeat,
  identity,
);
export const recordService = operationController(
  recordServiceDto,
  services.reproduction.recordService,
  identity,
);
export const recordDiagnosis = operationController(
  recordDiagnosisDto,
  services.reproduction.recordDiagnosis,
  identity,
);
export const recordFailure = operationController(
  recordFailureDto,
  services.reproduction.recordFailure,
  identity,
);
export const listReproduction = listController(
  services.reproduction.listReproduction,
  identity,
);
