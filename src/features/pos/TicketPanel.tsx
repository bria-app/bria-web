"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { soles, units } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DOCUMENT_LABEL, PAYMENT_LABEL, paymentInWords, type SalesDocumentType } from "@/types/pos";
import { PinField } from "@/features/emission/PinField";
import { ClientSection } from "./ClientSection";
import { PaymentSection } from "./PaymentSection";
import { TicketLineRow } from "./TicketLineRow";
import { TotalsList } from "./TotalsList";
import type { Till } from "./useTill";

const DOCS = Object.keys(DOCUMENT_LABEL) as SalesDocumentType[];

/** Right-hand sale panel: comprobante type, who it is for, the lines, totals, payment and «Cobrar». */
export function TicketPanel({ till, companyId }: { till: Till; companyId: string | null }) {
  const [openLine, setOpenLine] = useState<string | null>(null);
  const { lines, totals } = till;
  const blocked = till.problem ?? till.error;

  return (
    <section
      aria-label="Venta actual"
      className="flex flex-col overflow-y-auto rounded-3xl border border-border bg-surface shadow-soft lg:sticky lg:top-0 lg:max-h-[calc(100vh-8.5rem)]"
    >
      <div className="flex shrink-0 flex-col gap-3 border-b border-border p-4">
        <div role="radiogroup" aria-label="Tipo de comprobante" className="grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
          {DOCS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={till.doc === d}
              onClick={() => till.setDoc(d)}
              disabled={!!till.noIssue && d !== "nota_venta"}
              className={cn(
                "h-11 rounded-lg px-1 text-[13px] font-semibold transition-colors",
                till.doc === d ? "bg-surface text-text-primary shadow-soft" : "text-text-secondary hover:text-text-primary disabled:opacity-40",
              )}
            >
              {DOCUMENT_LABEL[d]}
            </button>
          ))}
        </div>
        <ClientSection doc={till.doc} client={till.client} onClient={till.setClient} onDoc={till.setDoc} total={totals.total} lookupCompanyId={till.setup?.client_lookup && !till.noIssue ? companyId : null} />
        {till.noIssue && <p className="rounded-xl bg-warning-soft px-3 py-2 text-[13px]">{till.noIssue}</p>}
        {till.doc === "nota_venta" ? (
          <p className="text-[12.5px] text-text-muted">La nota de venta es para tu control: no es comprobante de pago.</p>
        ) : till.real ? (
          <p className="text-[12.5px] font-semibold text-text-primary">Es real: al cobrar, la {DOCUMENT_LABEL[till.doc].toLowerCase()} se registra en SUNAT.</p>
        ) : (
          <p className="text-[12.5px] text-text-muted">Modo prueba: la {DOCUMENT_LABEL[till.doc].toLowerCase()} no tiene valor. La venta sí cuenta en tu caja e inventario.</p>
        )}
      </div>

      <div className="min-h-[170px] flex-1 overflow-y-auto px-2 py-1.5">
        {lines.length === 0 ? (
          <p className="px-3 py-8 text-center text-[14px] text-text-muted">Toca un producto o escanéalo para empezar.</p>
        ) : (
          <ul className="flex flex-col">
            {lines.map((line) => (
              <TicketLineRow
                key={line.product.id}
                line={line}
                open={openLine === line.product.id}
                onToggle={() => setOpenLine((id) => (id === line.product.id ? null : line.product.id))}
                onQuantity={(q) => till.setQuantity(line.product.id, q)}
                onPatch={(patch) => till.patchLine(line.product.id, patch)}
                onRemove={() => till.remove(line.product.id)}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-3 border-t border-border p-4 pb-0">
        {lines.length > 0 && (
          <div className="flex items-center justify-between text-[12.5px] text-text-muted">
            <span>
              {lines.length} {lines.length === 1 ? "producto" : "productos"} · <span className="font-mono">{units(totals.units)}</span>
            </span>
            <Button variant="ghost" onClick={till.clear} className="-mr-2">
              Vaciar venta
            </Button>
          </div>
        )}
        <TotalsList gross={totals.gross} discount={totals.discount} subtotal={totals.subtotal} igv={totals.igv} total={totals.total} />
        <PaymentSection
          method={till.payment}
          onMethod={till.setPayment}
          received={till.received}
          onReceived={till.setReceived}
          second={till.second}
          onSecond={till.setSecond}
          first={till.first}
          cash={till.cash}
        />
        {till.real && lines.length > 0 && <PinField label="Tu clave de emisión" value={till.pin} onChange={till.setPin} />}
        {lines.length > 0 && blocked && (
          <p role="status" className="rounded-xl bg-warning-soft px-3 py-2 text-[13px] font-semibold text-warning">
            {blocked}
          </p>
        )}
        {/* Always in sight, however long the sale gets. */}
        <div className="sticky bottom-0 -mx-4 bg-surface px-4 pb-4">
          <Button
            size="lg"
            onClick={() => void till.checkout()}
            disabled={!lines.length || !!till.problem || till.submitting}
            aria-busy={till.submitting || undefined}
            aria-keyshortcuts="F9"
            className="h-16 w-full flex-col gap-0 rounded-2xl text-[17px] font-bold"
          >
            <span>{till.submitting ? (till.doc === "nota_venta" ? "Registrando…" : "Cobrando y enviando a SUNAT…") : lines.length ? `Cobrar ${soles(totals.total)}` : "Cobrar"}</span>
            <span className="text-[11.5px] font-semibold opacity-75">
              {DOCUMENT_LABEL[till.doc]} · {PAYMENT_LABEL[till.payment]}{till.second && ` y ${paymentInWords(till.second.method)}`} · F9
            </span>
          </Button>
        </div>
      </div>
    </section>
  );
}
