import { feedingSchemas } from "@/shared/contracts/commands/feeding";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordFeedDto = feedingSchemas.feed;
export type RecordFeedDto = z.output<typeof recordFeedDto>;
