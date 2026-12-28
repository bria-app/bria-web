import type { BadgeTone } from "@/components/ui/Badge";
import type { EmissionDocumentType, EmissionStatus } from "@/types/emission";

export const DOC_LABEL: Record<EmissionDocumentType, string> = { boleta: "Boleta", factura: "Factura" };

export const STATUS: Record<EmissionStatus, { label: string; tone: BadgeTone }> = {
  aceptado: { label: "Aceptada", tone: "success" },
  pendiente: { label: "Por enviar", tone: "warning" },
  rechazado: { label: "Rechazada", tone: "danger" },
};
