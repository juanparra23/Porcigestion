export type PlatformFarm = {
  id: string;
  name: string;
  gestation_days: number;
  created_at: string;
  owner_name: string;
  owner_email: string;
  member_count: number;
};

export type PlatformSnapshot = { farms: PlatformFarm[] };

export type CreatePlatformFarm = {
  name: string;
  gestation_days: number;
  owner_name: string;
  owner_email: string;
  password: string;
};

export type PlatformFarmResult = { id: string; duplicate: boolean };
