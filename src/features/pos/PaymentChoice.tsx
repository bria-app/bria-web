"use client";

import { PAYMENT_LABEL, type PaymentMethod } from "@/types/pos";
import { TouchChoice } from "./TouchChoice";

const METHODS = Object.keys(PAYMENT_LABEL) as PaymentMethod[];

/** How the customer paid, when it may be left unsaid: a second tap takes it back. */
export function PaymentChoice({ value, onChange, label }: { value: PaymentMethod | ""; onChange: (method: PaymentMethod | "") => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {METHODS.map((m) => (
        <TouchChoice key={m} role="toggle" active={value === m} onClick={() => onChange(value === m ? "" : m)}>
          {PAYMENT_LABEL[m]}
        </TouchChoice>
      ))}
    </div>
  );
}
