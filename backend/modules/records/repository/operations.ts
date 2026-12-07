import type { RecordedOperation } from "@/shared/contracts/operations";
export type OperationChange = {
  id: string;
  table_name: string;
  record_id: string;
  before_row: Record<string, unknown> | null;
  after_row: Record<string, unknown> | null;
};
export interface OperationRepository {
  phase(value: "APPLY" | "UNDO"): Promise<void>;
  begin(
    actorId: string,
    requestId: string,
    action: string,
    payload: object,
  ): Promise<void>;
  complete(requestId: string, entityId: string): Promise<void>;
  find(id: string): Promise<RecordedOperation | undefined>;
  changes(id: string): Promise<OperationChange[]>;
  matches(change: OperationChange): Promise<boolean>;
  hasDependents(
    operationId: string,
    changes: OperationChange[],
  ): Promise<boolean>;
  restore(change: OperationChange): Promise<void>;
  reverseDerived(
    originalId: string,
    requestId: string,
    actorId: string,
  ): Promise<void>;
  markReversed(
    originalId: string,
    requestId: string,
    reason: string,
  ): Promise<void>;
  markReplacement(
    requestId: string,
    originalId: string,
    action: string,
    payload: object,
  ): Promise<void>;
}
