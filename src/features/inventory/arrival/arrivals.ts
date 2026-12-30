import type { Arrival } from "@/types/product-option";

/** Left unclaimed this long, it is no longer what she has in mind. */
const EXPIRES_MS = 120_000;

let waiting: { arrivals: Arrival[]; at: number } | null = null;
const listeners = new Set<() => void>();

/** Goods told to bria on any screen, on their way to «Llegó mercadería». */
export function sendArrivals(arrivals: Arrival[]): void {
  waiting = { arrivals, at: Date.now() };
  listeners.forEach((tell) => tell());
}

export function takeArrivals(): Arrival[] {
  const taken = waiting;
  waiting = null;
  return taken && Date.now() - taken.at < EXPIRES_MS ? taken.arrivals : [];
}

/** Calls `tell` whenever goods are sent. */
export function onArrivals(tell: () => void): () => void {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}
