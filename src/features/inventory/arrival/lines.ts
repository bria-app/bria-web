import { cleanDecimal, newRequestId } from "@/features/emission/draft";
import { IGV_RATE } from "@/lib/money";
import type { Arrival, ProductOption } from "@/types/product-option";
import type { Maybe } from "@/types/vocabulary";
import type { ArrivalLineBody } from "@/types/inventory";

export interface ArrivalLine {
  key: number;
  quantity: string;
  /** The product it is; null while it is being chosen or when it is new. */
  product: ProductOption | null;
  /** What it can be, to pick with one tap. Empty when it is new. */
  options: ProductOption[];
  name: string;
  price: string;
  /** What each one cost. Optional. */
  cost: string;
  barcode: string;
  /** What was said, to learn from the correction. */
  heard?: string;
  maybe?: Maybe | null;
}

export { cleanDecimal, newRequestId };

let nextKey = 1;
export const newProductLine = (name = "", barcode = "", quantity = ""): ArrivalLine => ({ key: nextKey++, quantity, product: null, options: [], name, price: "", cost: "", barcode });

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function fromArrival({ said, quantity, options, cost = "", price = "", maybe }: Arrival): ArrivalLine {
  const line = { ...newProductLine(capital(said), "", quantity ? String(quantity) : ""), cost, price, heard: capital(said), maybe: maybe && { ...maybe, heard: capital(said).includes(maybe.heard) ? maybe.heard : capital(maybe.heard) } };
  return options.length === 1 ? { ...line, product: options[0] } : { ...line, options };
}

/** Scanning the same product again counts one more. */
export function addProduct(lines: ArrivalLine[], product: ProductOption): ArrivalLine[] {
  const same = lines.find((l) => l.product?.id === product.id);
  if (same) return lines.map((l) => (l === same ? { ...l, quantity: String((Number(l.quantity) || 0) + 1) } : l));
  return [...lines, { ...newProductLine("", "", "1"), product }];
}

export const units = (lines: ArrivalLine[]) => lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

/** What all of it cost, or null while some cost is missing. */
export function totalCost(lines: ArrivalLine[]): number | null {
  if (!lines.length || lines.some((l) => !(Number(l.cost) > 0))) return null;
  return lines.reduce((sum, l) => sum + Number(l.cost) * (Number(l.quantity) || 0), 0);
}

/** What each one leaves without IGV, or null when the price or the cost is missing. */
export function profitEach(l: ArrivalLine): number | null {
  const price = Number(l.product ? l.product.price : l.price);
  return price > 0 && Number(l.cost) > 0 ? price / (1 + IGV_RATE) - Number(l.cost) : null;
}

const costBody = (l: ArrivalLine) => (Number(l.cost) > 0 ? Number(l.cost).toFixed(2) : null);

/** The first thing left to fix, or null when it can be added. */
export function arrivalProblem(lines: ArrivalLine[]): string | null {
  for (const l of lines) {
    const name = l.product?.name ?? l.name.trim();
    if (!l.product && l.options.length) return `Elige cuál es «${name}».`;
    if (!name) return "Falta el nombre del producto nuevo.";
    if (!(Number(l.quantity) > 0)) return `Falta cuántos llegaron de «${name}».`;
    if (!l.product && !(Number(l.price) > 0)) return `Falta a cuánto vendes «${name}».`;
  }
  return null;
}

export const toBody = (lines: ArrivalLine[]): ArrivalLineBody[] =>
  lines.map((l) =>
    l.product
      ? { product_id: l.product.id, quantity: Number(l.quantity), unit_cost: costBody(l) }
      : { name: l.name.trim(), unit_price: Number(l.price).toFixed(2), barcode: l.barcode.trim() || null, quantity: Number(l.quantity), unit_cost: costBody(l) },
  );
