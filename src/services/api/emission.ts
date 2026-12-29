/** Module «Emitir»: boletas and facturas sent to SUNAT. */
import { API_BASE_URL, apiClient } from "@/services/api/client";
import type { Activation, CancelReason, ClientFound, CurrentSale, Dictation, ElectronicDocument, EmissionSetup, IssueBody } from "@/types/emission";

const base = (companyId: string) => `/companies/${companyId}/electronic-documents`;

/** The link a customer can open, or null while bria is not published (HTTPS): nobody else reaches localhost. */
export const sharedPdfUrl = (d: ElectronicDocument) =>
  d.share_token && API_BASE_URL.startsWith("https://") ? `${API_BASE_URL}/comprobantes/${d.share_token}.pdf` : null;

export const emissionApi = {
  setup: (companyId: string) => apiClient.get<EmissionSetup>(`${base(companyId)}/setup`),
  client: (companyId: string, number: string) => apiClient.get<ClientFound>(`${base(companyId)}/clients/${number}`),
  list: (companyId: string) => apiClient.get<ElectronicDocument[]>(base(companyId)),
  issue: (companyId: string, body: IssueBody) => apiClient.post<ElectronicDocument>(base(companyId), body),
  dictate: (companyId: string, audio: Blob, current: CurrentSale | null) => {
    const form = new FormData();
    form.append("audio", audio, "venta");
    if (current) form.append("current", JSON.stringify(current));
    return apiClient.post<Dictation>(`${base(companyId)}/dictation`, form);
  },
  resend: (companyId: string, id: string) => apiClient.post<ElectronicDocument>(`${base(companyId)}/${id}/send`),
  /** Returns the credit note. */
  cancel: (companyId: string, id: string, requestId: string, reason: CancelReason) =>
    apiClient.post<ElectronicDocument>(`${base(companyId)}/${id}/cancel`, { request_id: requestId, reason }),
  backup: async (companyId: string, year: number, month: number): Promise<Blob> =>
    (await apiClient.getBlob(`${base(companyId)}/backup?year=${year}&month=${month}`)).blob,
  activation: (companyId: string) => apiClient.get<Activation>(`${base(companyId)}/activation`),
  saveCredentials: (companyId: string, form: FormData) => apiClient.put<Activation>(`${base(companyId)}/activation/credentials`, form),
  setLive: (companyId: string, live: boolean, password: string, ruc: string) =>
    apiClient.put<Activation>(`${base(companyId)}/activation/live`, { live, password, ruc }),
  deleteCredentials: (companyId: string, password: string) =>
    apiClient.post<Activation>(`${base(companyId)}/activation/delete`, { password }),
  pdf: async (companyId: string, id: string): Promise<Blob> => (await apiClient.getBlob(`${base(companyId)}/${id}/pdf`)).blob,
};
