import type { AnimalsInputs } from "@/shared/contracts/commands/animals";
export type Animal = {
  id: string;
  tag: string;
  sex: string;
  category: string;
  status: string;
  corral_id: string | null;
  parity: number;
};
export interface AnimalRepository {
  move(id: string, corralId: string): Promise<void>;
  require(id: string): Promise<Animal>;
  create(input: AnimalsInputs["animal"]): Promise<string>;
  setStatus(
    id: string,
    status: string,
    incrementParity?: boolean,
  ): Promise<void>;
}
