/** The brands and words of the shop, so bria writes them right. */
import { apiClient } from "@/services/api/client";
import type { ShopWord, Vocabulary } from "@/types/vocabulary";

const base = (companyId: string) => `/companies/${companyId}/vocabulary`;

export const vocabularyApi = {
  list: (companyId: string) => apiClient.get<Vocabulary>(base(companyId)),
  teach: (companyId: string, meant: string, heard: string) => apiClient.post<ShopWord>(base(companyId), { meant, heard }),
  learn: (companyId: string, corrections: { heard: string; final: string }[]) =>
    apiClient.post<ShopWord[]>(`${base(companyId)}/learn`, { corrections }),
  forget: (companyId: string, id: string) => apiClient.del<void>(`${base(companyId)}/${id}`),
};
