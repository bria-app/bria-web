import type { Arrival } from "@/types/product-option";

/** What bria understood. Opaque here: it goes back with the next question so «¿y ayer?» makes sense. */
export type AskedQuestion = Record<string, unknown>;

export interface Answer {
  heard: string;
  answer: string;
  rows: { label: string; value: string }[];
  link: { label: string; href: string } | null;
  /** The screen bria opens by itself. */
  go: { label: string; href: string } | null;
  /** The same words are a sale: they are written on the form of Emitir. */
  dictate: boolean;
  /** Goods that came: they are written on «Llegó mercadería». */
  arrivals: Arrival[];
  question: AskedQuestion;
}

/** The questions on the buttons, answered at once and without the AI. */
export type ReadyQuestion = "sales_today" | "sales_month" | "top_month" | "low_stock";
export type Ask = { audio: Blob } | { text: string } | { ready: ReadyQuestion };
