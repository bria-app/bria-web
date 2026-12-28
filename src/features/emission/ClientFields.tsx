"use client";

import { TextField } from "@/components/ui/TextField";
import { clientRequired, type ClientData } from "@/features/pos/client";
import type { ElectronicDocument, EmissionDocumentType } from "@/types/emission";
import { knownClient } from "./draft";
import { useClientLookup } from "./useClientLookup";

interface ClientFieldsProps {
  /** Given only when the name can be looked up from the DNI or RUC. */
  lookupCompanyId: string | null;
  doc: EmissionDocumentType;
  client: ClientData;
  total: number;
  phone: string;
  onPhone: (phone: string) => void;
  documents: ElectronicDocument[];
  onChange: (client: ClientData) => void;
}

/** Who it is for: RUC and business name on a factura; optional DNI and name on a small boleta. */
export function ClientFields({ lookupCompanyId, doc, client, total, documents, onChange, phone, onPhone }: ClientFieldsProps) {
  const factura = doc === "factura";
  const optional = clientRequired(doc, total) ? undefined : "Opcional";
  const digits = factura ? 11 : 8;
  const lookup = useClientLookup(lookupCompanyId, client, onChange);

  const setNumber = (value: string) => {
    const docNumber = value.replace(/\D/g, "").slice(0, digits);
    const known = docNumber.length === digits && !client.name.trim() ? knownClient(documents, docNumber) : null;
    onChange(known ?? { ...client, docNumber });
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <TextField
        label={factura ? "RUC" : "DNI"}
        hint={optional}
        inputMode="numeric"
        autoComplete="off"
        value={client.docNumber}
        onChange={(e) => setNumber(e.target.value)}
        className="[&_input]:font-mono"
      />
      <TextField
        label={factura ? "Razón social" : "Nombre"}
        hint={lookup?.message || optional}
        autoComplete="off"
        maxLength={250}
        value={client.name}
        onChange={(e) => onChange({ ...client, name: e.target.value })}
      />
      {factura && (
        <TextField
          label="Dirección"
          hint="Opcional"
          autoComplete="off"
          maxLength={250}
          value={client.address}
          onChange={(e) => onChange({ ...client, address: e.target.value })}
        />
      )}
      <TextField
        label="Celular"
        hint="Opcional, para enviarle el PDF por WhatsApp"
        inputMode="tel"
        autoComplete="off"
        value={phone}
        onChange={(e) => onPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
        className="[&_input]:font-mono"
      />
    </div>
  );
}
