import type { z } from "zod";
import { platformCommandSchema } from "@/shared/validation/platform";
export const createFarmDto = platformCommandSchema;
export type CreateFarmDto = z.output<typeof createFarmDto>;
