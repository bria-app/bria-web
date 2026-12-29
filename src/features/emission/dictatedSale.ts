import type { Dictation } from "@/types/emission";

/** Left unclaimed this long, it is no longer the sale she has in mind. */
const EXPIRES_MS = 120_000;

let waiting: { sale: Promise<Dictation>; at: number } | null = null;
const listeners = new Set<() => void>();

/** A sale told to bria on any screen, still being read, on its way to the form of Emitir. */
export function sendSale(sale: Promise<Dictation>): void {
  sale.catch(() => undefined); // whoever takes it shows the error
  waiting = { sale, at: Date.now() };
  listeners.forEach((tell) => tell());
}

export function takeSale(): Promise<Dictation> | null {
  const taken = waiting;
  waiting = null;
  return taken && Date.now() - taken.at < EXPIRES_MS ? taken.sale : null;
}

/** Calls `tell` whenever a sale is sent. */
export function onSale(tell: () => void): () => void {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}
