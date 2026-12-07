export type NewEvent = {
  id?: string;
  kind: string;
  date: string;
  animal_id?: string | null;
  lot_id?: string | null;
  product_id?: string | null;
  quantity?: number;
  weight?: number;
  amount?: number;
  notes?: string;
  details: object;
  actor_id: string;
  request_id: string;
};
export interface EventRepository {
  create(input: NewEvent): Promise<string>;
  latestDate(lotId?: string, animalId?: string): Promise<string | null>;
  duplicatePurchase(
    invoice: string,
    contactId: string,
    excludeId: string,
  ): Promise<boolean>;
  duplicateBirth(
    lotId: string,
    piglet: number,
    excludeId: string,
  ): Promise<boolean>;
  assignLitter(id: string, lotId: string, quantity: number): Promise<void>;
}
export interface AuditRepository {
  hasRequest(requestId: string): Promise<boolean>;
  record(
    actorId: string,
    action: string,
    entityId: string,
    details: object,
  ): Promise<void>;
}
