import type { PlatformFarm } from "@/shared/contracts/platform";
import type { AccountDirectory } from "@/backend/shared/application/accounts";
export type PriorCreation = {
  actor_id: string;
  details: { fingerprint?: string };
};
export interface PlatformRepository extends AccountDirectory {
  owner(farmId: string): Promise<string | undefined>;
  passwordReset(
    farmId: string,
    actorId: string,
    requestId: string,
  ): Promise<boolean>;
  lock(key: string): Promise<void>;
  priorCreation(farmId: string): Promise<PriorCreation | undefined>;
  exists(farmId: string): Promise<boolean>;
  hasMembership(userId: string): Promise<boolean>;
  createFarm(input: {
    id: string;
    name: string;
    ownerId: string;
    gestationDays: number;
  }): Promise<void>;
  assignOwner(farmId: string, userId: string, email: string): Promise<void>;
  audit(farmId: string, actorId: string, details: object): Promise<void>;
  list(): Promise<PlatformFarm[]>;
}
export interface PlatformUnitOfWork {
  run<T>(work: (repository: PlatformRepository) => Promise<T>): Promise<T>;
}
