import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { recordFeedDto } from "../dto/record-feed";
export const recordFeed = operationController(
  recordFeedDto,
  services.feeding.recordFeed,
  identity,
);
export const listFeeding = listController(
  services.feeding.listFeeding,
  identity,
);
