import type { CommerceInputs } from "@/shared/contracts/commands/commerce";
export type Contact = { id: string; name: string; kind: string };
export interface ContactRepository {
  require(id: string): Promise<Contact>;
  create(input: CommerceInputs["contact"]): Promise<string>;
}
export interface SaleRepository {
  create(input: {
    lotId: string;
    contactId: string;
    date: string;
    quantity: number;
    weight: number;
    price: number;
    destination: string;
    actorId: string;
    requestId: string;
    notes?: string;
  }): Promise<string>;
}
