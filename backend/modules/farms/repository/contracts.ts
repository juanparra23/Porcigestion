import type { Role } from "@/shared/contracts/farm";
export type FarmMembership = {
  id: string;
  name: string;
  role: Role;
  gestation_days: number;
  owner_id: string;
  permissions: string[];
};
export interface FarmAccessRepository {
  membership(userId: string): Promise<FarmMembership | undefined>;
  lock(key: string): Promise<void>;
}
