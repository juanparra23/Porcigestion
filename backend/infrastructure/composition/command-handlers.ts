import type { CommandHandlers } from "@/backend/shared/services/command.service";
import {
  invoke,
  assertChronology,
} from "@/backend/shared/services/command.service";
import { parsePayload } from "@/shared/validation/commands";
import { reverseOperation } from "@/backend/modules/records/service/reversal";
import { registerAnimal } from "@/backend/modules/animals/service/animals";
import {
  registerCorral,
  registerArea,
  openLot,
  recordMortality,
  recordWeight,
  transferLot,
} from "@/backend/modules/lots/service/lots";
import {
  recordService,
  recordDiagnosis,
  recordFailure,
  recordHeat,
} from "@/backend/modules/reproduction/service/reproduction";
import {
  recordFarrowing,
  recordBirth,
  recordTemperature,
  weanLitter,
  adoptPiglets,
} from "@/backend/modules/maternity/service/maternity";
import { registerProduct } from "@/backend/modules/inventory/service/inventory";
import { recordFeed } from "@/backend/modules/feeding/service/feeding";
import { recordTreatment } from "@/backend/modules/health/service/health";
import {
  registerContact,
  registerPurchase,
  registerSale,
} from "@/backend/modules/commerce/service/commerce";
import {
  recordExpense,
  recordPayment,
} from "@/backend/modules/finance/service/finance";
import {
  scheduleTask,
  completeTask,
} from "@/backend/modules/calendar/service/calendar";
import {
  assignMember,
  setMemberStatus,
  resetMemberPassword,
  createWorker,
} from "@/backend/modules/team/service/team";
export const commandHandlers: Required<CommandHandlers> = {
  reverse_operation: (payload, ctx) =>
    reverseOperation(payload, ctx, async (action, replacement, execution) => {
      const validated = parsePayload(action, replacement);
      await assertChronology(validated, execution.repositories);
      return invoke(commandHandlers, action, validated, execution);
    }),
  animal: registerAnimal,
  corral: registerCorral,
  area: registerArea,
  lot: openLot,
  mortality: recordMortality,
  weight: recordWeight,
  transfer: transferLot,
  service: recordService,
  diagnosis: recordDiagnosis,
  failure: recordFailure,
  heat: recordHeat,
  farrowing: recordFarrowing,
  birth: recordBirth,
  temperature: recordTemperature,
  weaning: weanLitter,
  adoption: adoptPiglets,
  product: registerProduct,
  feed: recordFeed,
  treatment: recordTreatment,
  contact: registerContact,
  purchase: registerPurchase,
  sale: registerSale,
  expense: recordExpense,
  payment: recordPayment,
  task: scheduleTask,
  complete_task: completeTask,
  member: assignMember,
  member_status: setMemberStatus,
  reset_member_password: resetMemberPassword,
  create_worker: createWorker,
};
