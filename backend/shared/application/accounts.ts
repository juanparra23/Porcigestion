export type AccountInput = {
  name: string;
  email: string;
  password: string;
  farmId: string;
  ownerId: string;
  requestId: string;
  purpose?: "farm_owner";
  fingerprint?: string;
};
export type AccountCreator = (input: AccountInput) => Promise<string>;
export interface AccountCredentials {
  verify(email: string, password: string): Promise<void>;
  change(userId: string, password: string): Promise<void>;
}
export type ProvisionedAccount = {
  id: string;
  provision: {
    farm_id?: string;
    owner_id?: string;
    request_id?: string;
    purpose?: string;
    fingerprint?: string;
  } | null;
};
export interface AccountDirectory {
  findByEmail(email: string): Promise<ProvisionedAccount | undefined>;
}
