import { FileText, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmissionDocumentType } from "@/types/emission";
import { DOC_LABEL } from "./labels";

const DOCS: { value: EmissionDocumentType; icon: typeof Receipt; hint: string }[] = [
  { value: "boleta", icon: Receipt, hint: "Para personas" },
  { value: "factura", icon: FileText, hint: "Para quien tiene RUC" },
];

export function DocumentTypePicker({ value, onChange }: { value: EmissionDocumentType; onChange: (doc: EmissionDocumentType) => void }) {
  return (
    <div role="radiogroup" aria-label="Comprobante" className="grid grid-cols-2 gap-3">
      {DOCS.map(({ value: doc, icon: Icon, hint }) => {
        const on = value === doc;
        return (
          <button
            key={doc}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => !on && onChange(doc)}
            className={cn(
              "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors",
              on ? "border-strong bg-strong text-strong-foreground" : "border-border bg-surface",
            )}
          >
            <Icon aria-hidden className="h-6 w-6 shrink-0" />
            <span className="min-w-0">
              <span className="block text-[17px] font-bold leading-tight">{DOC_LABEL[doc]}</span>
              <span className={cn("block text-[12.5px] leading-tight", on ? "opacity-80" : "text-text-muted")}>{hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
