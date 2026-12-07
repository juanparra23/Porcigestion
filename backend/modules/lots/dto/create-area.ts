import { lotsSchemas } from "@/shared/contracts/commands/lots";
import type { z } from "zod";
export const createAreaDto = lotsSchemas.area;
export type CreateAreaDto = z.output<typeof createAreaDto>;
