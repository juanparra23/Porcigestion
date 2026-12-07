import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { recordFarrowingDto } from "../dto/record-farrowing";
import { recordBirthDto } from "../dto/record-birth";
import { recordTemperatureDto } from "../dto/record-temperature";
import { adoptPigletsDto } from "../dto/adopt-piglets";
import { weanLitterDto } from "../dto/wean-litter";
export const recordFarrowing = operationController(
  recordFarrowingDto,
  services.maternity.recordFarrowing,
  identity,
);
export const recordBirth = operationController(
  recordBirthDto,
  services.maternity.recordBirth,
  identity,
);
export const recordTemperature = operationController(
  recordTemperatureDto,
  services.maternity.recordTemperature,
  identity,
);
export const adoptPiglets = operationController(
  adoptPigletsDto,
  services.maternity.adoptPiglets,
  identity,
);
export const weanLitter = operationController(
  weanLitterDto,
  services.maternity.weanLitter,
  identity,
);
export const listMaternity = listController(
  services.maternity.listMaternity,
  identity,
);
