export type NewTask = {
  title: string;
  kind: string;
  due_date: string;
  animal_id: string | null;
  lot_id: string | null;
};
export interface CalendarRepository {
  create(input: NewTask): Promise<string>;
  complete(id: string): Promise<boolean>;
  completeForAnimal(animalId: string, kinds?: string[]): Promise<void>;
  completeForLot(lotId: string, kind: string): Promise<void>;
}
