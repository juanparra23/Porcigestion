"use client";
import { useEffect, useState } from "react";
import { useFarm } from "@/frontend/context/farm-context";
import { createApiTransport } from "@/frontend/services/http-client";
import type { OperationReview } from "@/shared/contracts/operations";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/frontend/components/molecules/dialog";
import { Button } from "@/frontend/components/atoms/button";
import { RecordForm } from "./record-form";
import { forms } from "../config/forms";
export function CorrectionDialog({
  operationId,
  close,
}: {
  operationId: string;
  close: () => void;
}) {
  const { token, data, save } = useFarm();
  const [review, setReview] = useState<OperationReview | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    void createApiTransport(
      `/api/records/operations/${encodeURIComponent(operationId)}`,
    )<OperationReview>(token, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setReview(result);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "No se pudo revisar la operación.",
          );
      });
    return () => controller.abort();
  }, [token, operationId]);
  if (correcting && review)
    return (
      <RecordForm
        type={review.operation.action}
        data={data}
        initial={review.operation.payload}
        close={close}
        save={async (_type, replacement) => {
          await save("reverse_operation", {
            operation_id: operationId,
            reason,
            replacement,
          });
          close();
        }}
      />
    );
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent>
        <DialogTitle>Anular o corregir registro</DialogTitle>
        <DialogDescription>
          Se conservará el registro original y se revertirán sus efectos. La
          corrección y el nuevo registro se guardan juntos.
        </DialogDescription>
        {!review && !error && (
          <p role="status">Revisando movimientos dependientes…</p>
        )}
        {review && (
          <>
            <p>
              {forms[review.operation.action]?.title || review.operation.action}
            </p>
            {review.blockedReason && <p role="alert">{review.blockedReason}</p>}
            {review.operation.reason && (
              <p>Motivo registrado: {review.operation.reason}</p>
            )}
            {review.reversible && (
              <label>
                Motivo de la corrección
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
            )}
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-footer">
          <Button variant="outline" disabled={busy} onClick={close}>
            Cerrar
          </Button>
          {review?.reversible && (
            <>
              <Button
                variant="outline"
                disabled={busy || reason.trim().length < 10}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    await save("reverse_operation", {
                      operation_id: operationId,
                      reason,
                    });
                    close();
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : "No se pudo anular.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Anular registro
              </Button>
              {forms[review.operation.action] && (
                <Button
                  disabled={busy || reason.trim().length < 10}
                  onClick={() => setCorrecting(true)}
                >
                  Corregir datos
                </Button>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
