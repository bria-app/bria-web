"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { newRequestId } from "@/features/emission/draft";
import { PinField } from "@/features/emission/PinField";
import { type ClientData, clientDocType, clientProblem } from "@/features/pos/client";
import { ClientSection } from "@/features/pos/ClientSection";
import { useApi } from "@/hooks/useApi";
import { soles } from "@/lib/format";
import { emissionApi } from "@/services/api/emission";
import { posApi } from "@/services/api/pos";
import type { SalesOrder } from "@/types/pos";

interface IssueForSaleProps {
  order: SalesOrder;
  companyId: string;
  onClose: () => void;
  onIssued: (order: SalesOrder) => void;
}

/** A boleta or factura for a sale that has none, or whose own was rejected. */
export function IssueForSale({ order, companyId, onClose, onIssued }: IssueForSaleProps) {
  const setup = useApi(() => emissionApi.setup(companyId), [companyId]);
  const [doc, setDoc] = useState<"boleta" | "factura">(order.document_type === "factura" ? "factura" : "boleta");
  const [client, setClient] = useState<ClientData>({ docNumber: order.client_doc_number, name: order.client_name, address: order.client_address });
  const [pin, setPin] = useState("");
  const [requestId] = useState(newRequestId);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = Number(order.total);
  const real = setup.data?.environment === "produccion";
  const problem = setup.data?.problem ?? setup.error ?? clientProblem(doc, client, total);

  const issue = async () => {
    if (!setup.data) return;
    setSending(true);
    setError(null);
    try {
      onIssued(await posApi.issue(companyId, order.id, {
        request_id: requestId, document_type: doc, client_doc_type: clientDocType(doc, client.docNumber), client_doc_number: client.docNumber.trim(),
        client_name: client.name.trim(), client_address: doc === "factura" ? client.address.trim() : "", environment: setup.data.environment, pin,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo emitir. Inténtalo de nuevo.");
      setSending(false);
      setPin("");
    }
  };

  return (
    <Modal
      open
      onClose={() => !sending && onClose()}
      title={`Comprobante por ${soles(total)}`}
      size="sm"
      footer={
        <Button size="lg" className="w-full" loading={sending} disabled={!setup.data || !!problem || (real && pin.length < 4)} onClick={() => void issue()}>
          {sending ? "Enviando a SUNAT…" : `Emitir ${doc}`}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <p className={real ? "rounded-xl bg-danger-soft px-3.5 py-3 text-[14px] font-semibold text-danger" : "rounded-xl bg-warning-soft px-3.5 py-3 text-[14px]"}>
          {real ? "Es real: quedará registrada en SUNAT." : "Modo prueba: no tiene valor."}
        </p>
        <Segmented<"boleta" | "factura"> label="Comprobante" value={doc} onChange={setDoc} options={[{ value: "boleta", label: "Boleta" }, { value: "factura", label: "Factura" }]} />
        <ClientSection
          doc={doc}
          client={client}
          onClient={setClient}
          onDoc={(d) => d !== "nota_venta" && setDoc(d)}
          total={total}
          lookupCompanyId={setup.data?.client_lookup ? companyId : null}
        />
        {real && <PinField label="Tu clave de emisión" value={pin} onChange={setPin} />}
        {(error ?? problem) && <p role="alert" className="text-[14px] text-danger">{error ?? problem}</p>}
      </div>
    </Modal>
  );
}
