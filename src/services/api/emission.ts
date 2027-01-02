/** Module «Emitir»: boletas and facturas sent to SUNAT. */
import { API_BASE_URL, apiClient } from "@/services/api/client";
import type { PaymentMethod } from "@/types/pos";
import type { Activation, CancelReason, ClientFound, CurrentSale, Dictation, ElectronicDocument, EmissionSetup, IssueBody } from "@/types/emission";

const base = (companyId: string) => `/companies/${companyId}/electronic-documents`;

/** The link a customer can open, or null while bria is not published (HTTPS): nobody else reaches localhost. */
export const sharedPdfUrl = (d: ElectronicDocument) =>
  d.share_token && API_BASE_URL.startsWith("https://") ? `${API_BASE_URL}/comprobantes/${d.share_token}.pdf` : null;

export const emissionApi = {
  setup: (companyId: string) => apiClient.get<EmissionSetup>(`${base(companyId)}/setup`),
  client: (companyId: string, number: string) => apiClient.get<ClientFound>(`${base(companyId)}/clients/${number}`),
  list: (companyId: string) => apiClient.get<ElectronicDocument[]>(base(companyId)),
  /** `pin`: the key of real issuing; not needed in test mode. */
  issue: (companyId: string, body: IssueBody, pin: string) => apiClient.post<ElectronicDocument>(base(companyId), { ...body, pin }),
  dictate: (companyId: string, said: { audio: Blob } | { text: string }, current: CurrentSale | null) => {
    const form = new FormData();
    if ("audio" in said) form.append("audio", said.audio, "venta");
    else form.append("text", said.text);
    if (current) form.append("current", JSON.stringify(current));
    return apiClient.post<Dictation>(`${base(companyId)}/dictation`, form);
  },
  resend: (companyId: string, id: string) => apiClient.post<ElectronicDocument>(`${base(companyId)}/${id}/send`),
  setPayment: (companyId: string, id: string, method: PaymentMethod) =>
    apiClient.put<ElectronicDocument>(`${base(companyId)}/${id}/payment`, { payment_method: method }),
  /** Returns the credit note. */
  cancel: (companyId: string, id: string, requestId: string, reason: CancelReason, pin: string) =>
    apiClient.post<ElectronicDocument>(`${base(companyId)}/${id}/cancel`, { request_id: requestId, reason, pin }),
  backup: async (companyId: string, year: number, month: number): Promise<Blob> =>
    (await apiClient.getBlob(`${base(companyId)}/backup?year=${year}&month=${month}`)).blob,
  activation: (companyId: string) => apiClient.get<Activation>(`${base(companyId)}/activation`),
  saveCredentials: (companyId: string, form: FormData) => apiClient.put<Activation>(`${base(companyId)}/activation/credentials`, form),
  saveLegalName: (companyId: string, legalName: string, password: string) =>
    apiClient.put<Activation>(`${base(companyId)}/activation/legal-name`, { legal_name: legalName, password }),
  savePin: (companyId: string, pin: string, password: string) => apiClient.put<Activation>(`${base(companyId)}/activation/pin`, { pin, password }),
  setLive: (companyId: string, live: boolean, password: string, ruc: string) =>
    apiClient.put<Activation>(`${base(companyId)}/activation/live`, { live, password, ruc }),
  /** The last number SUNAT shows for a series: bria goes on after it. It never goes back. */
  confirmNumber: (companyId: string, series: string, last: number, password: string) =>
    apiClient.put<Activation>(`${base(companyId)}/activation/numbering`, { series, last, password }),
  deleteCredentials: (companyId: string, password: string) =>
    apiClient.post<Activation>(`${base(companyId)}/activation/delete`, { password }),
  /** `width`: of the paper, in millimetres. */
  pdf: async (companyId: string, id: string, width: 80 | 58 = 80): Promise<Blob> =>
    (await apiClient.getBlob(`${base(companyId)}/${id}/pdf?width=${width}`)).blob,
};
