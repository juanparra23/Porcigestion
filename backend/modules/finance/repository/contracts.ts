import type { Numeric } from "@/backend/shared/domain/values";
export type LedgerAccount = { id: string; amount: Numeric; paid: Numeric };
export type NewLedgerAccount = {
  event_id: string;
  date: string;
  direction: "Ingreso" | "Egreso";
  category: string;
  amount: number;
  paid: number;
  contact_id: string | null;
  due_date: string | null;
};
export interface FinanceRepository {
  require(id: string): Promise<LedgerAccount>;
  create(input: NewLedgerAccount): Promise<string>;
  addPayment(id: string, amount: number): Promise<void>;
}
