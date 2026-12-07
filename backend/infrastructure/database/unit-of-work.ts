import "server-only";
import type {
  UnitOfWork,
  FarmRepositories,
} from "@/backend/shared/application/unit-of-work";
import { transaction } from "./postgres";
import { farmAccessRepository } from "@/backend/modules/farms/repository/postgres/access";
import { animalRepository } from "@/backend/modules/animals/repository/postgres/animal";
import {
  lotRepository,
  corralRepository,
} from "@/backend/modules/lots/repository/postgres/lot";
import { inventoryRepository } from "@/backend/modules/inventory/repository/postgres/inventory";
import {
  contactRepository,
  saleRepository,
} from "@/backend/modules/commerce/repository/postgres/commerce";
import { financeRepository } from "@/backend/modules/finance/repository/postgres/finance";
import { calendarRepository } from "@/backend/modules/calendar/repository/postgres/calendar";
import {
  eventRepository,
  auditRepository,
} from "@/backend/modules/records/repository/postgres/record";
import { teamRepository } from "@/backend/modules/team/repository/postgres/team";
import { accountDirectory } from "@/backend/infrastructure/auth/pg-account-directory";
import { readWorkspace } from "@/backend/modules/workspace/repository/postgres/workspace";
import { operationRepository } from "@/backend/modules/records/repository/postgres/operations";
export const pgUnitOfWork: UnitOfWork = {
  run(work) {
    return transaction((c) =>
      work({
        access: farmAccessRepository(c),
        accounts: accountDirectory(c),
        forFarm(farmId): FarmRepositories {
          return {
            animals: animalRepository(c, farmId),
            lots: lotRepository(c, farmId),
            corrals: corralRepository(c, farmId),
            inventory: inventoryRepository(c, farmId),
            contacts: contactRepository(c, farmId),
            sales: saleRepository(c, farmId),
            finance: financeRepository(c, farmId),
            calendar: calendarRepository(c, farmId),
            events: eventRepository(c, farmId),
            audits: auditRepository(c, farmId),
            team: teamRepository(c, farmId),
            operations: operationRepository(c, farmId),
          };
        },
        snapshot: async (actor, platformAdmin) =>
          readWorkspace(
            c,
            actor,
            platformAdmin,
            await farmAccessRepository(c).membership(actor.id),
          ),
      }),
    );
  },
};
