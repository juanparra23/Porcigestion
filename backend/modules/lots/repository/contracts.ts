import type { Numeric } from "@/backend/shared/domain/values";
import type { LotsInputs } from "@/shared/contracts/commands/lots";
import type { areaStages } from "@/shared/contracts/farm";
type AreaStage = (typeof areaStages)[number];
export type Lot = {
  id: string;
  code: string;
  stage: string;
  corral_id: string | null;
  mother_id: string | null;
  initial_count: number;
  current_count: number;
  initial_weight: Numeric;
  current_weight: Numeric;
  start_date: string | Date;
  feed_cost: Numeric;
  other_cost: Numeric;
  revenue: Numeric;
};
export type Corral = {
  area_id: string;
  active: boolean;
  id: string;
  code: string;
  stage: AreaStage;
  capacity: number;
};
export type NewLot = {
  initial_age_days?: number;
  code: string;
  stage: string;
  corral_id: string;
  mother_id?: string;
  initial_count: number;
  current_count: number;
  start_date: string;
  initial_weight: number;
  current_weight: number;
  other_cost?: number;
};
export interface LotRepository {
  recordMovement(input: {
    type: "ENTRADA" | "MORTALIDAD" | "TRASLADO" | "VENTA";
    date: string;
    source?: string;
    destination?: string;
    quantity: number;
    weight: number;
    actorId: string;
    requestId: string;
    saleLineId?: string;
    cause?: string;
    sex?: string;
    notes?: string;
  }): Promise<void>;
  recordWeighing(input: {
    lotId: string;
    date: string;
    population: number;
    weight: number;
    actorId: string;
    requestId: string;
  }): Promise<void>;
  require(id: string): Promise<Lot>;
  create(input: NewLot): Promise<string>;
  takeOut(
    id: string,
    balance: number,
    weight: number,
    revenue: number,
  ): Promise<void>;
  setWeight(id: string, weight: number): Promise<void>;
  transfer(
    id: string,
    corralId: string,
    stage: string,
    weight: Numeric,
  ): Promise<void>;
  adjust(id: string, quantity: number, weight: number): Promise<void>;
  addCost(id: string, kind: "feed" | "other", amount: number): Promise<void>;
}
export interface CorralRepository {
  createArea(input: LotsInputs["area"]): Promise<string>;
  requireArea(
    id: string,
  ): Promise<{ id: string; stage: AreaStage; active: boolean }>;
  defaultArea(stage: string): Promise<string>;
  openLot(id: string, excludeLot?: string): Promise<string | undefined>;
  require(id: string): Promise<Corral>;
  create(input: LotsInputs["corral"]): Promise<string>;
  occupancy(
    id: string,
    excludeLot?: string,
  ): Promise<{ capacity: number; used: number } | undefined>;
}
