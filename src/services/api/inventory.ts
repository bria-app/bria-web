import { apiClient } from "@/services/api/client";
import type { ProductDTO } from "@/types/api";
import type {
  AdjustmentMode,
  AdjustmentReason,
  AdjustmentResult,
  ArrivalLineBody,
  Arrived,
  InventoryOverview,
  InventoryValuation,
  ProductImportResult,
  ProductImportRow,
  ProductTimeline,
  ProductWriteBody,
} from "@/types/inventory";

const base = (companyId: string) => `/companies/${companyId}`;

/** Catalog writes with image, barcode, custom attributes and initial stock. */
export const catalogApi = {
  create: (companyId: string, body: ProductWriteBody) =>
    apiClient.post<ProductDTO>(`${base(companyId)}/products`, body),
  update: (companyId: string, id: string, body: ProductWriteBody) =>
    apiClient.patch<ProductDTO>(`${base(companyId)}/products/${id}`, body),
  import: (companyId: string, rows: ProductImportRow[], updateExisting: boolean) =>
    apiClient.post<ProductImportResult>(`${base(companyId)}/products/import`, {
      rows,
      update_existing: updateExisting,
    }),
  timeline: (companyId: string, id: string) =>
    apiClient.get<ProductTimeline>(`${base(companyId)}/products/${id}/timeline`),
};

export const stockApi = {
  overview: (companyId: string, includeInactive = false) =>
    apiClient.get<InventoryOverview>(
      `${base(companyId)}/inventory/overview${includeInactive ? "?include_inactive=true" : ""}`,
    ),
  /** Value by category and by brand; cost figures are null for role seller. */
  valuation: (companyId: string) =>
    apiClient.get<InventoryValuation>(`${base(companyId)}/inventory/valuation`),
  /** Repeating a `request_id` adds nothing more. */
  receive: (companyId: string, body: { request_id: string; lines: ArrivalLineBody[] }) =>
    apiClient.post<Arrived[]>(`${base(companyId)}/inventory/arrivals`, body),
  adjust: (
    companyId: string,
    body: { product_id: string; mode: AdjustmentMode; quantity: number; reason: AdjustmentReason; note?: string },
  ) => apiClient.post<AdjustmentResult>(`${base(companyId)}/inventory/adjustments`, body),
};
