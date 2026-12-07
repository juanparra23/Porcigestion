import "server-only";
import { commandDependencies } from "./dependencies";
import { commandHandlers } from "./command-handlers";
import { pgQueryUnitOfWork } from "@/backend/infrastructure/database/feature-read.repository";
import { createAnimalsService } from "@/backend/modules/animals/service/animals";
import { createLotsService } from "@/backend/modules/lots/service/lots";
import { createReproductionService } from "@/backend/modules/reproduction/service/reproduction";
import { createMaternityService } from "@/backend/modules/maternity/service/maternity";
import { createInventoryService } from "@/backend/modules/inventory/service/inventory";
import { createFeedingService } from "@/backend/modules/feeding/service/feeding";
import { createHealthService } from "@/backend/modules/health/service/health";
import { createCommerceService } from "@/backend/modules/commerce/service/commerce";
import { createFinanceService } from "@/backend/modules/finance/service/finance";
import { createCalendarService } from "@/backend/modules/calendar/service/calendar";
import { createTeamService } from "@/backend/modules/team/service/team";
import { createRecordsService } from "@/backend/modules/records/service/records";
import { createFarmsService } from "@/backend/modules/farms/service/farms";
export const services = {
  animals: createAnimalsService(commandDependencies, pgQueryUnitOfWork),
  lots: createLotsService(commandDependencies, pgQueryUnitOfWork),
  reproduction: createReproductionService(
    commandDependencies,
    pgQueryUnitOfWork,
  ),
  maternity: createMaternityService(commandDependencies, pgQueryUnitOfWork),
  inventory: createInventoryService(commandDependencies, pgQueryUnitOfWork),
  feeding: createFeedingService(commandDependencies, pgQueryUnitOfWork),
  health: createHealthService(commandDependencies, pgQueryUnitOfWork),
  commerce: createCommerceService(commandDependencies, pgQueryUnitOfWork),
  finance: createFinanceService(commandDependencies, pgQueryUnitOfWork),
  calendar: createCalendarService(commandDependencies, pgQueryUnitOfWork),
  team: createTeamService(commandDependencies, pgQueryUnitOfWork),
  records: createRecordsService(
    pgQueryUnitOfWork,
    commandDependencies,
    commandHandlers.reverse_operation,
  ),
  farms: createFarmsService(commandDependencies.unitOfWork),
};
