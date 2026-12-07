import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { createProductDto } from "../dto/create-product";
export const createProduct = operationController(
  createProductDto,
  services.inventory.createProduct,
  identity,
);
export const listProducts = listController(
  services.inventory.listProducts,
  identity,
);
export const listMovements = listController(
  services.inventory.listMovements,
  identity,
);
