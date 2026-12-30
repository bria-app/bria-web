import { cleanDecimal, newRequestId } from "@/features/emission/draft";
import type { Arrival, ProductOption } from "@/types/product-option";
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
  barcode: string;
}

export { cleanDecimal, newRequestId };

let nextKey = 1;
export const newProductLine = (name = "", barcode = "", quantity = ""): ArrivalLine => ({ key: nextKey++, quantity, product: null, options: [], name, price: "", barcode });

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function fromArrival({ said, quantity, options }: Arrival): ArrivalLine {
  const line = newProductLine(capital(said), "", quantity ? String(quantity) : "");
  return options.length === 1 ? { ...line, product: options[0] } : { ...line, options };
}

/** Scanning the same product again counts one more. */
export function addProduct(lines: ArrivalLine[], product: ProductOption): ArrivalLine[] {
  const same = lines.find((l) => l.product?.id === product.id);
  if (same) return lines.map((l) => (l === same ? { ...l, quantity: String((Number(l.quantity) || 0) + 1) } : l));
  return [...lines, { ...newProductLine("", "", "1"), product }];
}

export const units = (lines: ArrivalLine[]) => lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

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
      ? { product_id: l.product.id, quantity: Number(l.quantity) }
      : { name: l.name.trim(), unit_price: Number(l.price).toFixed(2), barcode: l.barcode.trim() || null, quantity: Number(l.quantity) },
  );
