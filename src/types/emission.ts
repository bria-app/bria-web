import type { PaymentMethod } from "@/types/pos";
import type { ProductOption } from "@/types/product-option";
import type { Maybe } from "@/types/vocabulary";

/** Electronic comprobantes sent to SUNAT (module «Emitir»). Money arrives as decimal strings. */
export type EmissionDocumentType = "boleta" | "factura";
/** Only «produccion» has tax value. */
export type EmissionEnvironment = "beta" | "produccion";
export type EmissionStatus = "pendiente" | "aceptado" | "rechazado";

export interface EmissionLine {
  description: string;
  quantity: string;
  unit_price: string;
  total: string;
  /** The product of the inventory it is, if any. */
  product_id: string | null;
}

export interface ElectronicDocument {
  id: string;
  environment: EmissionEnvironment;
  document_type: EmissionDocumentType;
  number: string;
  client_doc_type: "dni" | "ruc" | "none";
  client_doc_number: string;
  client_name: string;
  client_address: string;
  lines: EmissionLine[];
  subtotal: string;
  igv: string;
  total: string;
  issued_at: string;
  status: EmissionStatus;
  sunat_code: string;
  sunat_message: string;
  /** Secret part of the link that opens the PDF without an account; empty until SUNAT accepts it. */
  share_token: string;
  /** On a credit note, the comprobante it undoes. */
  corrects_number: string;
  /** The credit note that undid this one, or empty. */
  cancelled_by: string;
  can_cancel: boolean;
  /** Empty: nobody said. */
  payment_method?: PaymentMethod | "";
}

export interface EmissionSetup {
  environment: EmissionEnvironment;
  issuer_name: string;
  issuer_ruc: string;
  /** Why this company cannot issue yet, or null. */
  problem: string | null;
  /** Whether a sale can be dictated. */
  dictation: boolean;
  /** Whether a DNI or RUC brings the customer's name. */
  client_lookup: boolean;
}

export interface ClientFound {
  number: string;
  name: string;
  address: string;
  /** Something to look at before issuing, or empty. */
  warning: string;
}

export interface PricePart {
  quantity: string;
  unit_price: string;
}

/** «Dos pantalones, 250»: the price of each line under both readings. */
export interface PriceChoice {
  amount: string;
  each: PricePart[];
  total: PricePart[];
}

/** What was understood from a voice note. It only fills the form. */
export interface Dictation {
  transcript: string;
  document_type: EmissionDocumentType;
  client_doc_number: string;
  client_name: string;
  client_address: string;
  client_phone: string;
  /** `unit_price` is empty when it has to be typed, or picked from `choice`. */
  lines: { description: string; maybe?: Maybe | null; quantity: string; unit_price: string; choice: PriceChoice | null; product: ProductOption | null; options: ProductOption[] }[];
  payment?: PaymentMethod | "";
  /** What the person must check or complete. */
  doubts: string[];
  /** It was not a sale but something for bria («llévame al inicio»). */
  other: boolean;
}

/** What the form already holds, sent with a voice note that adds to it or corrects it. */
export interface CurrentSale {
  document_type: EmissionDocumentType;
  client_doc_number: string;
  client_name: string;
  client_address: string;
  client_phone: string;
  payment: PaymentMethod | "";
  lines: { description: string; quantity: string; unit_price: string; product_id: string | null }[];
}

export interface IssueBody {
  /** What the screen said. If the account changed mode meanwhile, nothing is issued. */
  environment: EmissionEnvironment;
  /** One per comprobante: sending it again returns the same comprobante instead of a second one. */
  request_id: string;
  document_type: EmissionDocumentType;
  client_doc_type: "dni" | "ruc" | "none";
  client_doc_number: string;
  client_name: string;
  client_address: string;
  /** Only to close the day: it is not on the comprobante. */
  payment_method: PaymentMethod | null;
  lines: { description: string; quantity: string; unit_price: string; product_id: string | null }[];
}

/** SUNAT catalog 09: the operation was called off, or everything was returned. */
export type CancelReason = "01" | "06";

export interface Activation {
  /** Why this server cannot issue for real, or null. */
  unavailable: string | null;
  ruc: string;
  /** The name SUNAT has for that RUC, on every real comprobante. Empty until the owner writes it. */
  legal_name: string;
  shop_name: string;
  /** Whether the key asked for each real comprobante was created. */
  has_pin: boolean;
  configured: boolean;
  live: boolean;
  certificate_name: string;
  certificate_expires_at: string | null;
  sol_user_hint: string;
  numbering: { series: string; name: string; next: number }[];
  /** A number SUNAT already had: nothing is issued until the owner checks it. Empty when all is well. */
  clash: string;
  /** Last automatic copy of the database, or null when there is none. */
  last_backup_at: string | null;
}
