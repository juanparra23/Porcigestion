import { animalsSchemas } from "@/shared/contracts/commands/animals";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createAnimalDto = animalsSchemas.animal;
export type CreateAnimalDto = z.output<typeof createAnimalDto>;
