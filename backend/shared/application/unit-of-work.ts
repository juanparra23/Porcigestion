import type { Actor } from "@/backend/shared/domain/values";
import type {
  FarmAccessRepository,
  FarmMembership,
} from "@/backend/modules/farms/public";
import type { AnimalRepository } from "@/backend/modules/animals/public";
import type {
  LotRepository,
  CorralRepository,
} from "@/backend/modules/lots/public";
import type { InventoryRepository } from "@/backend/modules/inventory/public";
import type {
  ContactRepository,
  SaleRepository,
} from "@/backend/modules/commerce/public";
import type { FinanceRepository } from "@/backend/modules/finance/public";
import type { CalendarRepository } from "@/backend/modules/calendar/public";
import type {
  EventRepository,
  AuditRepository,
} from "@/backend/modules/records/public";
import type { TeamRepository } from "@/backend/modules/team/public";
import type {
  AccountCreator,
  AccountCredentials,
  AccountDirectory,
} from "@/backend/shared/application/accounts";
import type { Snapshot } from "@/shared/contracts/farm";
import type { OperationRepository } from "@/backend/modules/records/public";
export interface FarmRepositories {
  animals: AnimalRepository;
  lots: LotRepository;
  corrals: CorralRepository;
  inventory: InventoryRepository;
  contacts: ContactRepository;
  sales: SaleRepository;
  finance: FinanceRepository;
  calendar: CalendarRepository;
  events: EventRepository;
  audits: AuditRepository;
  team: TeamRepository;
  operations: OperationRepository;
}
export interface WorkspaceSession {
  access: FarmAccessRepository;
  accounts: AccountDirectory;
  forFarm(farmId: string): FarmRepositories;
  snapshot(actor: Actor, platformAdmin: boolean): Promise<Snapshot>;
}
export interface UnitOfWork {
  run<T>(work: (session: WorkspaceSession) => Promise<T>): Promise<T>;
}
export type CommandExecution = {
  actor: Actor;
  farm: FarmMembership;
  requestId: string;
  eventId: string;
  repositories: FarmRepositories;
  accounts: AccountDirectory;
  createAccount: AccountCreator;
  credentials: AccountCredentials;
};
