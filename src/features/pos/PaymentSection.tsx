"use client";

import { soles } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SecondPayment } from "./useTill";
import { PAYMENT_LABEL, paymentInWords, type PaymentMethod } from "@/types/pos";
import { moneyInput, toNumber } from "./cart";
import { TouchChoice } from "./TouchChoice";

const METHODS = Object.keys(PAYMENT_LABEL) as PaymentMethod[];

interface PaymentSectionProps {
  method: PaymentMethod;
  onMethod: (method: PaymentMethod) => void;
  received: string;
  onReceived: (value: string) => void;
  second: SecondPayment | null;
  onSecond: (second: SecondPayment | null) => void;
  /** What the first way pays once the second one is taken off. */
  first: number;
  /** What is paid in cash. */
  cash: number;
}

/** How she pays: one way, or two («S/ 50 en efectivo y el resto por Yape»). Change only for the cash. */
export function PaymentSection({ method, onMethod, received, onReceived, second, onSecond, first, cash: total }: PaymentSectionProps) {
  const amount = toNumber(received);
  const bills = Array.from(new Set([10, 50, 100].map((m) => Math.ceil(total / m) * m)))
    .filter((v) => v > total)
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-2.5">
      <div role="radiogroup" aria-label="Forma de pago" className="grid grid-cols-[repeat(auto-fit,minmax(104px,1fr))] gap-1.5">
        {METHODS.map((m) => (
          <TouchChoice key={m} active={method === m} onClick={() => onMethod(m)} className="px-2">
            {PAYMENT_LABEL[m]}
          </TouchChoice>
        ))}
      </div>

      {second ? (
        <div className="flex flex-col gap-2 rounded-xl bg-surface-soft p-3">
          <p className="text-[13px] text-text-secondary">
            <span className="font-mono font-semibold text-text-primary">{soles(Math.max(first, 0))}</span> con {paymentInWords(method)} y el resto con:
          </p>
          <div role="radiogroup" aria-label="La otra forma de pago" className="flex flex-wrap gap-1.5">
            {METHODS.filter((m) => m !== method).map((m) => (
              <TouchChoice key={m} active={second.method === m} onClick={() => onSecond({ ...second, method: m })} className="px-3">
                {PAYMENT_LABEL[m]}
              </TouchChoice>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-11 w-[150px] items-center gap-2 rounded-xl border border-border bg-surface px-3 focus-within:border-accent-text focus-within:ring-4 focus-within:ring-primary/20">
              <span className="text-[12.5px] text-text-muted">S/</span>
              <input
                value={second.amount}
                onChange={(e) => onSecond({ ...second, amount: moneyInput(e.target.value) })}
                inputMode="decimal"
                autoFocus
                aria-label={`Cuánto pagó con ${paymentInWords(second.method)}`}
                className="h-full min-w-0 flex-1 bg-transparent font-mono text-[14px] text-text-primary outline-none"
              />
            </label>
            <button type="button" onClick={() => onSecond(null)} className="h-11 px-2 text-[13px] font-semibold text-accent-text">
              Pagó de una sola forma
            </button>
          </div>
        </div>
      ) : (
        first > 0 && (
          <button
            type="button"
            onClick={() => onSecond({ method: method === "efectivo" ? "yape" : "efectivo", amount: "" })}
            className="min-h-9 self-start text-[13px] font-semibold text-accent-text hover:underline"
          >
            + Pagó de dos formas
          </button>
        )
      )}

      {total > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <label
            className={cn(
              "flex h-11 w-[150px] items-center gap-2 rounded-xl border bg-surface px-3 focus-within:ring-4",
              received !== "" && amount < total
                ? "border-danger focus-within:ring-danger/15"
                : "border-border focus-within:border-accent-text focus-within:ring-primary/20",
            )}
          >
            <span className="text-[12.5px] text-text-muted">Recibe</span>
            <input
              value={received}
              onChange={(e) => onReceived(moneyInput(e.target.value))}
              inputMode="decimal"
              placeholder="exacto"
              className="h-full min-w-0 flex-1 bg-transparent font-mono text-[14px] text-text-primary outline-none placeholder:font-sans placeholder:text-text-muted"
            />
          </label>
          {bills.map((v) => (
            <TouchChoice key={v} role="toggle" mono active={amount === v} onClick={() => onReceived(v.toFixed(2))}>
              {soles(v)}
            </TouchChoice>
          ))}
          <p
            aria-live="polite"
            className={cn("ml-auto text-[14px] font-semibold", received !== "" && amount < total ? "text-danger" : "text-success")}
          >
            {received === "" ? "" : amount < total ? `Faltan ${soles(total - amount)}` : `Vuelto ${soles(amount - total)}`}
          </p>
        </div>
      )}
    </div>
  );
}
