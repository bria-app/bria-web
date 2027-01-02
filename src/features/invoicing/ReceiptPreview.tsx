"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Printer } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { soles } from "@/lib/format";
import type { CompanyDTO } from "@/types/api";
import { DOCUMENT_LABEL, type SalesOrder } from "@/types/pos";
import { DocumentResult } from "@/features/emission/DocumentResult";
import type { ElectronicDocument } from "@/types/emission";
import { saleDocument } from "./saleDocument";
import { Ticket } from "./Ticket";

// Paper is always black on white, whatever the screen theme.
const PRINT_CSS = `
#pos-print-root { display: none; }
@media print {
  @page { size: 80mm auto; margin: 0; }
  body > *:not(#pos-print-root) { display: none !important; }
  #pos-print-root { display: block !important; }
  #pos-print-root .pos-ticket { width: 80mm !important; padding: 4mm !important; border: 0 !important; background: white !important; color: black !important; }
  #pos-print-root .pos-ticket * { color: black !important; border-color: black !important; }
}
`;

interface ReceiptPreviewProps {
  order: SalesOrder | null;
  company: CompanyDTO | null;
  open: boolean;
  onClose: () => void;
  /** After a checkout: the main action goes back to an empty till. */
  onNewSale?: () => void;
  /** Whether this person may undo its boleta or factura, and what follows. */
  canCancel?: boolean;
  /** Opens on why it is undone. */
  startCancel?: boolean;
  onCancelled?: () => void;
}

/** Comprobante shown right after charging, and for reprints from the sale detail. */
export function ReceiptPreview({ order, company, open, onClose, onNewSale, canCancel = false, startCancel = false, onCancelled }: ReceiptPreviewProps) {
  // After sending it again or undoing it, what SUNAT answered.
  const [changed, setChanged] = useState<{ of: string; document: ElectronicDocument } | null>(null);
  if (!order) return null;
  const change = order.change != null && Number(order.change) > 0 ? ` · Vuelto ${soles(order.change)}` : "";

  const issued = saleDocument(order);
  if (issued) {
    const now = changed?.of === issued.id ? changed.document : issued;
    return (
      <Modal
        open={open}
        onClose={onClose}
        title={onNewSale ? (change ? change.slice(3) : `Cobrado ${soles(order.total)}`) : `${DOCUMENT_LABEL[order.document_type]} ${issued.number}`}
        description={onNewSale && change ? `Cobraste ${soles(order.total)} y recibiste ${soles(order.amount_received ?? 0)}` : undefined}
        size="sm"
        footer={
          <Button size="lg" className="w-full" variant={onNewSale ? undefined : "strong"} onClick={onNewSale ?? onClose}>
            {onNewSale ? "Nueva venta" : "Cerrar"}
          </Button>
        }
      >
        <DocumentResult
          key={now.id}
          companyId={order.company_id}
          document={now}
          canCancel={canCancel}
          startCancel={startCancel}
          onUpdate={(document) => {
            setChanged({ of: issued.id, document });
            if (document.corrects_number) onCancelled?.();
          }}
        />
        {now.status === "rechazado" && !now.corrects_number && (
          <p className="mt-4 rounded-xl bg-warning-soft px-4 py-3 text-[14px]">La venta quedó hecha. Ábrela en Ventas para hacerle otra boleta o factura.</p>
        )}
      </Modal>
    );
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={onNewSale ? `Cobrado ${soles(order.total)}` : `${DOCUMENT_LABEL[order.document_type]} ${order.document_number}`}
        description={onNewSale ? `${DOCUMENT_LABEL[order.document_type]} ${order.document_number}${change}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer aria-hidden className="h-4 w-4" /> Imprimir
            </Button>
            {onNewSale ? (
              <Button onClick={onNewSale} autoFocus>
                <Plus aria-hidden className="h-4 w-4" /> Nueva venta
              </Button>
            ) : (
              <Button variant="strong" onClick={onClose} autoFocus>
                Cerrar
              </Button>
            )}
          </>
        }
      >
        {onNewSale && (
          <div aria-hidden className="mb-4 flex justify-center">
            {/* Right after charging: a check draws itself, then the comprobante comes out of the printer. */}
            <svg viewBox="0 0 52 52" className="h-14 w-14">
              <circle cx="26" cy="26" r="23" pathLength={1} fill="none" strokeWidth={3} className="ok-circle stroke-success" />
              <path d="M15 27l7 7 15-16" pathLength={1} fill="none" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="ok-check stroke-success" />
            </svg>
          </div>
        )}
        <div className="overflow-hidden rounded-2xl bg-surface-muted py-5">
          <div className={onNewSale ? "ticket-print" : undefined}>
            <Ticket order={order} company={company} />
          </div>
        </div>
      </Modal>
      {open &&
        createPortal(
          <div id="pos-print-root">
            <style>{PRINT_CSS}</style>
            <Ticket order={order} company={company} />
          </div>,
          document.body,
        )}
    </>
  );
}
