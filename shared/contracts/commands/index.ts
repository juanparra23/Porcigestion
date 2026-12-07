import { z } from "zod";
import { animalsSchemas } from "./animals";
import { lotsSchemas } from "./lots";
import { reproductionSchemas } from "./reproduction";
import { maternitySchemas } from "./maternity";
import { inventorySchemas } from "./inventory";
import { feedingSchemas } from "./feeding";
import { healthSchemas } from "./health";
import { commerceSchemas } from "./commerce";
import { financeSchemas } from "./finance";
import { calendarSchemas } from "./calendar";
import { teamSchemas } from "./team";
import { recordsSchemas } from "./records";
export const commandSchemas = {
  ...animalsSchemas,
  ...lotsSchemas,
  ...reproductionSchemas,
  ...maternitySchemas,
  ...inventorySchemas,
  ...feedingSchemas,
  ...healthSchemas,
  ...commerceSchemas,
  ...financeSchemas,
  ...calendarSchemas,
  ...teamSchemas,
  ...recordsSchemas,
};
export type CommandType = keyof typeof commandSchemas;
export type CommandPayloads = {
  [K in CommandType]: z.output<(typeof commandSchemas)[K]>;
};
export type ValidatedCommand = {
  [K in CommandType]: {
    type: K;
    requestId: string;
    payload: CommandPayloads[K];
  };
}[CommandType];
