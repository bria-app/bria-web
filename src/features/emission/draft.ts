/** The comprobante being written: plain text fields, checked with the same rules as the API. */
import { round2 } from "@/lib/money";
import { clientDocType, clientProblem, EMPTY_CLIENT, type ClientData } from "@/features/pos/client";
import type { Maybe } from "@/types/vocabulary";
import type { PaymentMethod } from "@/types/pos";
import type { ProductOption } from "@/types/product-option";
import type { CurrentSale, Dictation, ElectronicDocument, EmissionDocumentType, EmissionEnvironment, IssueBody, PriceChoice, PricePart } from "@/types/emission";

export interface DraftLine {
  key: number;
  description: string;
  quantity: string;
  price: string;
  /** A dictated price still waiting for «cada uno» or «por todos». */
  choice?: PriceChoice | null;
  /** The product of the inventory it is. Without one, nothing in the inventory moves. */
  product?: LineProduct | null;
  /** What a dictated line can be, to pick with one tap. */
  options?: ProductOption[];
  /** What was dictated, to learn from the correction. */
  heard?: string;
  maybe?: Maybe | null;
}

export interface LineProduct {
  id: string;
  name: string;
  /** Unknown when it comes from an earlier sale. */
  stock: number | null;
}

export const isMobile = (phone: string) => /^9\d{8}$/.test(phone);

export type Reading = "each" | "total";

export interface Draft {
  doc: EmissionDocumentType;
  lines: DraftLine[];
  client: ClientData;
  /** Customer's mobile, only to open their chat afterwards: it is not part of the comprobante. */
  phone: string;
  /** How she was paid, if she wants to say. */
  payment: PaymentMethod | "";
}

let nextKey = 1;
export const emptyLine = (): DraftLine => ({ key: nextKey++, description: "", quantity: "1", price: "" });
export const emptyDraft = (doc: EmissionDocumentType = "boleta"): Draft => ({ doc, lines: [emptyLine()], client: EMPTY_CLIENT, phone: "", payment: "" });

/** A dictated sale as a draft: from here on it is the same as a typed one. */
export function dictatedDraft(d: Dictation, documents: ElectronicDocument[]): Draft {
  const spoken = { docNumber: d.client_doc_number, name: d.client_name, address: d.client_address };
  const known = spoken.docNumber && !spoken.name ? knownClient(documents, spoken.docNumber) : null;
  const lines = d.lines.map((l) => ({ key: nextKey++, description: l.description, heard: l.description, maybe: l.maybe, quantity: l.quantity, price: l.unit_price, choice: l.choice, product: l.product, options: l.options }));
  return { doc: d.document_type, lines: lines.length ? lines : [emptyLine()], client: known ?? spoken, phone: d.client_phone, payment: d.payment ?? "" };
}

export const partsTotal = (parts: PricePart[]) => round2(parts.reduce((sum, p) => sum + Number(p.quantity) * Number(p.unit_price), 0));

/** Applies «cada uno» or «por todos» to the lines asked about. A total may need two lines to add up to the cent. */
export function answerPrices(lines: DraftLine[], keys: number[], reading: Reading): DraftLine[] {
  return lines.flatMap((l) =>
    l.choice && keys.includes(l.key)
      ? l.choice[reading].map((part) => ({ ...l, choice: null, key: nextKey++, quantity: part.quantity, price: part.unit_price }))
      : [l],
  );
}

/** The form as context for the next voice note, or null while it is empty. */
export function currentSale(d: Draft): CurrentSale | null {
  const lines = d.lines.filter((l) => !isBlank(l));
  if (!lines.length && !d.client.docNumber && !d.client.name.trim() && !d.phone) return null;
  return {
    document_type: d.doc,
    client_doc_number: d.client.docNumber,
    client_name: d.client.name,
    client_address: d.client.address,
    client_phone: d.phone,
    payment: d.payment,
    lines: lines.map((l) => ({ description: l.description, quantity: l.quantity, unit_price: l.price, product_id: l.product?.id ?? null })),
  };
}

/** From the picker. The same product again is one more of it. */
export function addProduct(lines: DraftLine[], p: ProductOption): DraftLine[] {
  const same = lines.find((l) => l.product?.id === p.id && !l.choice);
  if (same) return lines.map((l) => (l === same ? { ...l, quantity: String((Number(l.quantity) || 0) + 1) } : l));
  return [...lines.filter((l) => !isBlank(l)), { ...emptyLine(), description: p.name, price: p.price, product: p }];
}

/** What may be typed in a number field: digits and one decimal point (a comma counts as one). */
export function cleanDecimal(value: string, decimals: number): string {
  const [whole, ...rest] = value.replace(/,/g, ".").replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, decimals)}` : whole;
}

export const isBlank = (l: DraftLine) => !l.description.trim() && !l.price;
export const lineTotal = (l: DraftLine) => round2((Number(l.quantity) || 0) * (Number(l.price) || 0));
export const draftTotal = (d: Draft) => round2(d.lines.reduce((sum, l) => sum + lineTotal(l), 0));

/** The first thing left to fix, or null when it can be issued. */
export function draftProblem(d: Draft): string | null {
  const lines = d.lines.filter((l) => !isBlank(l));
  if (!lines.length) return "Escribe qué vendiste y su precio.";
  for (const l of lines) {
    if (!l.description.trim()) return "Falta escribir qué vendiste.";
    const name = `«${l.description.trim()}»`;
    if (l.choice) return `Elige si el precio de «${l.description.trim()}» es de cada uno o por todos.`;
    if (!(Number(l.quantity) > 0)) return `Falta la cantidad de ${name}.`;
    if (l.product && !Number.isInteger(Number(l.quantity))) return `${name} es de tu inventario: escribe una cantidad entera.`;
    if (!(lineTotal(l) > 0)) return `Falta el precio de ${name}.`;
  }
  if (d.phone && !isMobile(d.phone)) return "El celular debe tener 9 dígitos y empezar con 9. Corrígelo o bórralo.";
  return clientProblem(d.doc, d.client, draftTotal(d));
}

export function toBody(d: Draft, requestId: string, environment: EmissionEnvironment): IssueBody {
  return {
    environment,
    request_id: requestId,
    document_type: d.doc,
    client_doc_type: clientDocType(d.doc, d.client.docNumber) as IssueBody["client_doc_type"],
    client_doc_number: d.client.docNumber.trim(),
    client_name: d.client.name.trim(),
    client_address: d.doc === "factura" ? d.client.address.trim() : "",
    payment_method: d.payment || null,
    lines: d.lines
      .filter((l) => !isBlank(l))
      .map((l) => ({ description: l.description.trim(), quantity: String(Number(l.quantity)), unit_price: Number(l.price).toFixed(2), product_id: l.product?.id ?? null })),
  };
}

/** `crypto.randomUUID` only exists over HTTPS; a phone on the shop's Wi-Fi may open bria over HTTP. */
export function newRequestId(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export interface Frequent {
  description: string;
  price: string;
  productId: string | null;
}

/** What she sold lately, most repeated first, with its latest price. Nothing to register beforehand. */
export function frequentItems(documents: ElectronicDocument[], max = 6): Frequent[] {
  const seen = new Map<string, Frequent & { times: number }>();
  for (const line of documents.filter((d) => !d.corrects_number).flatMap((d) => d.lines)) {
    const key = line.description.toLowerCase();
    const item = seen.get(key);
    if (item) item.times++;
    else seen.set(key, { description: line.description, price: Number(line.unit_price).toFixed(2), productId: line.product_id, times: 1 });
  }
  return [...seen.values()].sort((a, b) => b.times - a.times).slice(0, max);
}

/** The latest name and address used with this DNI or RUC, so she only types them once. */
export function knownClient(documents: ElectronicDocument[], number: string): ClientData | null {
  const found = documents.find((d) => d.client_doc_number === number && d.client_name);
  return found ? { docNumber: number, name: found.client_name, address: found.client_address } : null;
}
