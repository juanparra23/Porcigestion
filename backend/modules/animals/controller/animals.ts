import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { createAnimalDto } from "../dto/create-animal";
export const createAnimal = operationController(
  createAnimalDto,
  services.animals.createAnimal,
  identity,
);
export const listAnimals = listController(
  services.animals.listAnimals,
  identity,
);
