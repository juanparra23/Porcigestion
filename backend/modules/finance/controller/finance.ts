import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { recordExpenseDto } from "../dto/record-expense";
import { recordPaymentDto } from "../dto/record-payment";
export const recordExpense = operationController(
  recordExpenseDto,
  services.finance.recordExpense,
  identity,
);
export const recordPayment = operationController(
  recordPaymentDto,
  services.finance.recordPayment,
  identity,
);
export const listAccounts = listController(
  services.finance.listAccounts,
  identity,
);
