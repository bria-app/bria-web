import type { Maybe } from "@/types/vocabulary";

/** «¿Dijiste Levi's?»: bria is not sure, so she says. */
export function MaybeWord({ maybe, onYes, onNo }: { maybe: Maybe; onYes: () => void; onNo: () => void }) {
  return (
    <div className="col-span-full flex flex-wrap items-center gap-2 rounded-xl bg-warning-soft px-3.5 py-2">
      <p className="mr-auto text-[14px]">
        Escuché «{maybe.heard}». ¿Dijiste <strong>{maybe.meant}</strong>?
      </p>
      <button type="button" onClick={onYes} className="min-h-11 rounded-xl border border-border bg-surface px-4 text-[14px] font-semibold">
        Sí
      </button>
      <button type="button" onClick={onNo} className="min-h-11 px-3 text-[14px] font-semibold text-accent-text">
        No
      </button>
    </div>
  );
}

/** The text with the brand in place of what was heard. */
export const withMeant = (text: string, maybe: Maybe) => text.replace(maybe.heard, () => maybe.meant);
