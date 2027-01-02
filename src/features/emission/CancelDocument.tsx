"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { emissionApi } from "@/services/api/emission";
import type { CancelReason, ElectronicDocument } from "@/types/emission";
import { newRequestId } from "./draft";
import { docLabel } from "./labels";
import { PinField } from "./PinField";

const REASONS: { value: CancelReason; label: string }[] = [
  { value: "01", label: "Me equivoqué o la venta no se hizo" },
  { value: "06", label: "El cliente devolvió todo" },
];

interface CancelDocumentProps {
  companyId: string;
  document: ElectronicDocument;
  onCancelled: (note: ElectronicDocument) => void;
  /** She already said she wants to undo it. */
  startOpen?: boolean;
}

/** Undoes the whole comprobante with a credit note: two taps, because it cannot be taken back. */
export function CancelDocument({ companyId, document: d, onCancelled, startOpen = false }: CancelDocumentProps) {
  const [open, setOpen] = useState(startOpen);
  const [reason, setReason] = useState<CancelReason>("01");
  // One per attempt to undo: a retry after a lost connection returns the same note.
  const [requestId] = useState(newRequestId);
  const real = d.environment === "produccion";
  const [pin, setPin] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = async () => {
    setSending(true);
    setError(null);
    try {
      onCancelled(await emissionApi.cancel(companyId, d.id, requestId, reason, pin));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo anular. Inténtalo de nuevo.");
      setSending(false);
      setPin("");
    }
  };

  if (!open)
    return (
      <Button variant="ghost" size="lg" onClick={() => setOpen(true)}>
        Anular
      </Button>
    );
  return (
    <fieldset disabled={sending} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border p-4 text-left">
      <legend className="px-1 text-[15px] font-semibold">¿Por qué la anulas?</legend>
      {REASONS.map((r) => (
        <label key={r.value} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="radio" name={`motivo-${d.id}`} checked={reason === r.value} onChange={() => setReason(r.value)} className="h-5 w-5 shrink-0 accent-primary" />
          {r.label}
        </label>
      ))}
      <p className="text-[14px] text-text-secondary">
        Se emite una nota de crédito por el total de la {docLabel(d).toLowerCase()} {d.number}. No se puede deshacer.
      </p>
      {real && <PinField label="Tu clave de emisión" value={pin} onChange={setPin} />}
      {error && (
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
      )}
      <Button variant="danger" size="lg" loading={sending} disabled={real && pin.length < 4} onClick={cancel}>
        Sí, anular
      </Button>
      <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>
        No anular
      </Button>
    </fieldset>
  );
}
