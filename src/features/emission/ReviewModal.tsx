"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { soles } from "@/lib/format";
import { DOC_LABEL } from "./labels";
import { PinField } from "./PinField";
import { PAYMENT_LABEL } from "@/types/pos";
import type { IssueBody } from "@/types/emission";

interface ReviewModalProps {
  /** Exactly what will be sent; null while closed. */
  body: IssueBody | null;
  total: number;
  /** Where the PDF will be sent; empty when it was not given. */
  phone: string;
  sending: boolean;
  error: string | null;
  onIssue: (pin: string) => void;
  onClose: () => void;
}

/** Last look before issuing. It shows the request itself, so what she reads is what is sent. */
export function ReviewModal({ body, total, phone, sending, error, onIssue, onClose }: ReviewModalProps) {
  // The check belongs to this exact comprobante: reviewing another one starts unchecked.
  const [checked, setChecked] = useState<IssueBody | null>(null);
  const [pin, setPin] = useState("");
  const real = body?.environment === "produccion";
  const ready = !!body && checked === body;
  const issue = () => {
    onIssue(pin);
    setPin("");
  };
  const label = body ? DOC_LABEL[body.document_type] : "";
  return (
    <Modal
      open={!!body}
      onClose={() => {
        if (sending) return;
        setPin("");
        onClose();
      }}
      title="¿Está todo bien?"
      size="sm"
      footer={
        <div className="flex w-full flex-col gap-3">
          <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-4 text-[16px] font-semibold has-[:not(:checked)]:border-primary has-[:not(:checked)]:ring-4 has-[:not(:checked)]:ring-primary/20">
            <input
              type="checkbox"
              checked={ready}
              disabled={sending}
              onChange={(e) => setChecked(e.target.checked ? body : null)}
              className="h-6 w-6 shrink-0 accent-primary"
            />
            {ready ? "Está correcto" : "Marca aquí si está correcto"}
          </label>
          {real && ready && <PinField label="Tu clave de emisión" value={pin} onChange={setPin} autoFocus />}
          <Button size="lg" disabled={!ready || (real && pin.length < 4)} loading={sending} onClick={issue} className="h-14 w-full text-[16px]">
            {sending ? "Enviando a SUNAT…" : `Emitir ${label.toLowerCase()}`}
          </Button>
          <Button variant="ghost" size="lg" disabled={sending} onClick={onClose}>
            Corregir
          </Button>
        </div>
      }
    >
      {body && (
        <div className="flex flex-col gap-4 text-[15px]">
          {real ? (
            <p className="rounded-xl bg-danger-soft px-3.5 py-3 text-[14px] font-semibold text-danger">Es real: quedará registrada en SUNAT.</p>
          ) : (
            <p className="rounded-xl bg-warning-soft px-3.5 py-3 text-[14px]">Modo prueba: no tiene valor.</p>
          )}
          <div>
            <p className="text-[13px] text-text-muted">{label} para</p>
            <p className="break-words font-semibold">{body.client_name || "Cliente sin nombre"}</p>
            {body.client_doc_number && (
              <p className="font-mono text-text-secondary">
                {body.client_doc_type.toUpperCase()} {body.client_doc_number}
              </p>
            )}
            {body.payment_method && <p className="text-text-secondary">Pagó con {PAYMENT_LABEL[body.payment_method].toLowerCase()}</p>}
            {phone && (
              <p className="text-text-secondary">
                WhatsApp <span className="font-mono">{phone.replace(/(\d{3})(?=\d)/g, "$1 ")}</span>
              </p>
            )}
          </div>
          <ul className="flex flex-col gap-2 border-t border-border pt-4">
            {body.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span className="min-w-0 break-words">
                  {l.quantity} × {l.description}
                  {l.product_id && <span className="block text-[13px] text-text-muted">{body.environment === "produccion" ? "Sale de tu inventario" : "En modo prueba no sale de tu inventario"}</span>}
                </span>
                <span className="shrink-0 font-mono">{soles(Number(l.quantity) * Number(l.unit_price))}</span>
              </li>
            ))}
          </ul>
          <p className="flex items-baseline justify-between border-t border-border pt-4">
            <span className="font-semibold">Total</span>
            <span className="font-mono text-[24px] font-semibold">{soles(total)}</span>
          </p>
          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-[14px] text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
