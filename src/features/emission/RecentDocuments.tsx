import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { dateTime, soles } from "@/lib/format";
import type { ElectronicDocument } from "@/types/emission";
import { DOC_LABEL, STATUS } from "./labels";

/** The latest comprobantes; a tap opens one to share it again or finish sending it. */
export function RecentDocuments({ documents, onOpen }: { documents: ElectronicDocument[]; onOpen: (d: ElectronicDocument) => void }) {
  if (!documents.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-[20px] font-bold tracking-[-0.02em]">Últimos comprobantes</h2>
      <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
        {documents.map((d) => (
          <li key={d.id} className="border-t border-border first:border-t-0">
            <button type="button" onClick={() => onOpen(d)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-soft">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{d.client_name || d.lines[0]?.description}</span>
                <span className="block truncate text-[13px] text-text-muted">
                  {DOC_LABEL[d.document_type]} {d.number} · {dateTime(d.issued_at)}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="font-mono text-[15px]">{soles(d.total)}</span>
                <Badge tone={STATUS[d.status].tone}>{STATUS[d.status].label}</Badge>
              </span>
              <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
