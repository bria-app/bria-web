import type { BadgeTone } from "@/components/ui/Badge";
import type { ElectronicDocument, EmissionDocumentType, EmissionStatus } from "@/types/emission";

export const DOC_LABEL: Record<EmissionDocumentType, string> = { boleta: "Boleta", factura: "Factura" };

export const docLabel = (d: ElectronicDocument) => (d.corrects_number ? "Nota de crédito" : DOC_LABEL[d.document_type]);

export const STATUS: Record<EmissionStatus, { label: string; tone: BadgeTone }> = {
  aceptado: { label: "Aceptada", tone: "success" },
  pendiente: { label: "Por enviar", tone: "warning" },
  rechazado: { label: "Rechazada", tone: "danger" },
};
