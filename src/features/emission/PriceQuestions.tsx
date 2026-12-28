import { soles } from "@/lib/format";
import { partsTotal, type DraftLine, type Reading } from "./draft";

interface PriceQuestionsProps {
  /** Lines whose price can be read two ways («dos pantalones, 250»). */
  lines: DraftLine[];
  /** One key answers that line; several answer them all the same way. */
  onAnswer: (keys: number[], reading: Reading) => void;
}

const OPTION = "flex min-h-14 flex-col items-center justify-center rounded-xl border border-border bg-surface px-2 py-2 text-center transition-colors hover:border-accent-text";

/** Settles each doubtful price with a tap: both answers show what that line would add up to. */
export function PriceQuestions({ lines, onAnswer }: PriceQuestionsProps) {
  if (!lines.length) return null;
  const all = lines.map((l) => l.key);
  return (
    <section aria-label="Precios por confirmar" className="flex flex-col gap-4 rounded-2xl bg-primary-soft p-4">
      <h2 className="text-[17px] font-bold text-text-primary">{lines.length > 1 ? "¿Esos precios son…?" : "¿Ese precio es…?"}</h2>
      {lines.map(({ key, description, quantity, choice }) =>
        choice ? (
          <div key={key} className="flex flex-col gap-2">
            <p className="break-words text-[15px] text-text-primary">
              <b>
                {quantity} × {description}
              </b>
              , {soles(choice.amount)}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={OPTION} onClick={() => onAnswer([key], "total")}>
                <span className="text-[15px] font-bold">Por los {quantity}</span>
                <span className="font-mono text-[13px] text-text-secondary">Suma {soles(partsTotal(choice.total))}</span>
              </button>
              <button type="button" className={OPTION} onClick={() => onAnswer([key], "each")}>
                <span className="text-[15px] font-bold">Cada uno</span>
                <span className="font-mono text-[13px] text-text-secondary">Suma {soles(partsTotal(choice.each))}</span>
              </button>
            </div>
          </div>
        ) : null,
      )}
      {lines.length > 1 && (
        <div className="flex flex-wrap items-center gap-x-4 border-t border-border pt-2 text-[14px] font-semibold text-accent-text">
          <button type="button" className="min-h-11" onClick={() => onAnswer(all, "total")}>
            Todos son por el total
          </button>
          <button type="button" className="min-h-11" onClick={() => onAnswer(all, "each")}>
            Todos son cada uno
          </button>
        </div>
      )}
    </section>
  );
}
