import { maternitySchemas } from "@/shared/contracts/commands/maternity";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordTemperatureDto = maternitySchemas.temperature;
export type RecordTemperatureDto = z.output<typeof recordTemperatureDto>;
