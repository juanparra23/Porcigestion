export const reversibleActions = [
  "animal",
  "corral",
  "area",
  "lot",
  "mortality",
  "weight",
  "transfer",
  "heat",
  "service",
  "diagnosis",
  "failure",
  "farrowing",
  "birth",
  "temperature",
  "adoption",
  "weaning",
  "product",
  "feed",
  "treatment",
  "contact",
  "purchase",
  "sale",
  "expense",
  "payment",
  "task",
  "complete_task",
] as const;
export type ReversibleAction = (typeof reversibleActions)[number];
export type RecordedOperation = {
  id: string;
  action: string;
  status: "APPLIED" | "REVERSED";
  payload: Record<string, unknown>;
  entity_id: string | null;
  reason: string | null;
};
export type OperationReview = {
  operation: RecordedOperation;
  reversible: boolean;
  blockedReason: string | null;
};
