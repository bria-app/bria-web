/** «Cierre del día». */
import { apiClient } from "@/services/api/client";
import type { DayCount, DaySales } from "@/types/closing";

const base = (companyId: string) => `/companies/${companyId}/day-closing`;

export const closingApi = {
  day: (companyId: string, day: string) => apiClient.get<DaySales>(`${base(companyId)}?day=${day}`),
  close: (companyId: string, day: string, count: DayCount) => apiClient.put<DaySales>(`${base(companyId)}/${day}`, count),
};
