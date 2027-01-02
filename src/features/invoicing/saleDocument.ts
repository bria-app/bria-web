import type { ElectronicDocument } from "@/types/emission";
import type { SalesOrder } from "@/types/pos";

/** The comprobante of a sale as «Emitir» shows it, or null when the sale has none of SUNAT. */
export function saleDocument(o: SalesOrder): ElectronicDocument | null {
  const c = o.comprobante;
  if (!c || o.document_type === "nota_venta") return null;
  return {
    id: c.id, environment: c.environment, document_type: o.document_type, number: c.number, status: c.status, sunat_code: "", sunat_message: c.message,
    client_doc_type: o.client_doc_type, client_doc_number: o.client_doc_number, client_name: o.client_name, client_address: o.client_address,
    lines: [], subtotal: String(o.subtotal), igv: String(o.igv), total: String(o.total), issued_at: o.sold_at, share_token: c.share_token,
    corrects_number: "", cancelled_by: "", can_cancel: c.status === "aceptado" && o.status === "completed",
  };
}
