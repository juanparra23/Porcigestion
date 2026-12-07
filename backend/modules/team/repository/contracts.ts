export type MemberInput = {
  userId: string;
  email: string;
  role: string;
  permissions: string[];
};
export interface TeamRepository {
  setActive(userId: string, active: boolean): Promise<string>;
  hasOtherFarm(userId: string): Promise<boolean>;
  roleOf(userId: string): Promise<string | undefined>;
  hasManager(excludeUserId?: string): Promise<boolean>;
  save(input: MemberInput, update: boolean): Promise<string | undefined>;
}
