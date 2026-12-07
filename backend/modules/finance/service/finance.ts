import type { RecordExpenseDto } from "../dto/record-expense";
import type { RecordPaymentDto } from "../dto/record-payment";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { BusinessRuleError } from "@/shared/errors";
import { assertPayment } from "@/backend/modules/finance/domain/rules";
import { loadLot } from "@/backend/modules/lots/public";
import { recordEvent } from "@/backend/modules/records/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function createLedger(
  ctx: CommandExecution,
  p: { date: string; paid: number; contact_id?: string; due_date?: string },
  direction: "Ingreso" | "Egreso",
  category: string,
  amount: number,
) {
  assertPayment(amount, p.paid);
  return ctx.repositories.finance.create({
    event_id: ctx.eventId,
    date: p.date,
    direction,
    category,
    amount,
    paid: p.paid,
    contact_id: p.contact_id || null,
    due_date: p.due_date || null,
  });
}
export async function recordExpense(
  p: RecordExpenseDto,
  ctx: CommandExecution,
) {
  const lot = p.lot_id ? await loadLot(ctx, p.lot_id, p.date) : undefined;
  await recordEvent(ctx, "expense", p, p, lot);
  if (lot) await ctx.repositories.lots.addCost(lot.id, "other", p.amount);
  await createLedger(ctx, p, "Egreso", p.category, p.amount);
  return ctx.eventId;
}
export async function recordPayment(
  p: RecordPaymentDto,
  ctx: CommandExecution,
) {
  const account = await ctx.repositories.finance.require(p.ledger_id);
  if (p.amount > Number(account.amount) - Number(account.paid))
    throw new BusinessRuleError("El abono supera el saldo pendiente.");
  await recordEvent(ctx, "payment", p);
  await ctx.repositories.finance.addPayment(account.id, p.amount);
  return ctx.eventId;
}

export function createFinanceService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    recordExpense: bindOperation("expense", recordExpense, dependencies),
    recordPayment: bindOperation("payment", recordPayment, dependencies),
    listAccounts: bindQuery(
      { collection: "ledger", views: ["finance"] },
      queries,
    ),
  };
}
