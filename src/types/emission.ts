/** Electronic comprobantes sent to SUNAT (module «Emitir»). Money arrives as decimal strings. */
export type EmissionDocumentType = "boleta" | "factura";
export type EmissionStatus = "pendiente" | "aceptado" | "rechazado";

export interface EmissionLine {
  description: string;
  quantity: string;
  unit_price: string;
  total: string;
}

export interface ElectronicDocument {
  id: string;
  environment: "beta";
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
}

export interface EmissionSetup {
  environment: "beta";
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
  lines: { description: string; quantity: string; unit_price: string; choice: PriceChoice | null }[];
  /** What the person must check or complete. */
  doubts: string[];
}

/** What the form already holds, sent with a voice note that adds to it or corrects it. */
export interface CurrentSale {
  document_type: EmissionDocumentType;
  client_doc_number: string;
  client_name: string;
  client_address: string;
  client_phone: string;
  lines: { description: string; quantity: string; unit_price: string }[];
}

export interface IssueBody {
  /** One per comprobante: sending it again returns the same comprobante instead of a second one. */
  request_id: string;
  document_type: EmissionDocumentType;
  client_doc_type: "dni" | "ruc" | "none";
  client_doc_number: string;
  client_name: string;
  client_address: string;
  lines: { description: string; quantity: string; unit_price: string }[];
}
