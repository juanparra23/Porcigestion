import "server-only";
import { createAreaDto } from "../dto/create-area";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { createLotDto } from "../dto/create-lot";
import { createCorralDto } from "../dto/create-corral";
import { recordMortalityDto } from "../dto/record-mortality";
import { recordWeightDto } from "../dto/record-weight";
import { transferLotDto } from "../dto/transfer-lot";

export const createArea = operationController(
  createAreaDto,
  services.lots.createArea,
  identity,
);
export const listAreas = listController(services.lots.listAreas, identity);

export const createLot = operationController(
  createLotDto,
  services.lots.createLot,
  identity,
);
export const createCorral = operationController(
  createCorralDto,
  services.lots.createCorral,
  identity,
);
export const recordMortality = operationController(
  recordMortalityDto,
  services.lots.recordMortality,
  identity,
);
export const recordWeight = operationController(
  recordWeightDto,
  services.lots.recordWeight,
  identity,
);
export const transferLot = operationController(
  transferLotDto,
  services.lots.transferLot,
  identity,
);
export const listLots = listController(services.lots.listLots, identity);
export const listCorrals = listController(services.lots.listCorrals, identity);
