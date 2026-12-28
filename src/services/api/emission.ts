/** Module «Emitir»: boletas and facturas sent to SUNAT. */
import { API_BASE_URL, apiClient } from "@/services/api/client";
import type { ClientFound, CurrentSale, Dictation, ElectronicDocument, EmissionSetup, IssueBody } from "@/types/emission";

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
  pdf: async (companyId: string, id: string): Promise<Blob> => (await apiClient.getBlob(`${base(companyId)}/${id}/pdf`)).blob,
};
