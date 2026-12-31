import type { PaymentMethod } from "./pos";

type Numeric = string;

/** What came in on a day, from the till and from «Emitir» (GET /day-closing). */
export interface DaySales {
  day: string;
  total: Numeric;
  sales: number;
  /** `method` is empty for comprobantes where nobody said how they were paid. */
  payments: { method: PaymentMethod | ""; total: Numeric; sales: number }[];
  unsaid: { id: string; number: string; client_name: string; total: Numeric }[];
  /** Without IGV; null when no unit sold has its cost written. */
  profit: Numeric | null;
  units_without_cost: number;
  test_mode: boolean;
  cash_sales: Numeric;
  closing: DayClosing | null;
  previous: { day: string; counted: Numeric } | null;
}

export interface DayCount {
  opening: Numeric;
  withdrawn: Numeric;
  counted: Numeric;
  note: string;
}

export interface DayClosing extends DayCount {
  expected: Numeric;
  /** Above zero there is money left over. */
  difference: Numeric;
  closed_at: string;
  /** Cash sales changed after counting. */
  outdated: boolean;
}
