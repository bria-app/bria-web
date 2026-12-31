import { soles } from "@/lib/format";
import { longDate } from "@/lib/lima";
import { PAYMENT_LABEL } from "@/types/pos";
import type { DaySales } from "@/types/closing";

export const methodLabel = (method: DaySales["payments"][number]["method"]) => (method ? PAYMENT_LABEL[method] : "Sin decir cómo pagó");

export const salesCount = (n: number) => `${n} ${n === 1 ? "venta" : "ventas"}`;

/** «Cuadra», «Faltan S/ 6.00» or «Sobran S/ 6.00». */
export function verdict(difference: number): string {
  if (!difference) return "La caja cuadra";
  return difference < 0 ? `Faltan ${soles(-difference)}` : `Sobran ${soles(difference)}`;
}

/** The day in a few lines, to send to whoever wants to know. */
export function dayText(d: DaySales, shop: string): string {
  const c = d.closing;
  return [
    `*${shop ? `${shop} · ` : ""}${longDate(d.day)}*`,
    `Vendiste ${soles(d.total)} en ${salesCount(d.sales)}`,
    d.profit !== null && d.sales > 0 && `Ganaste ${soles(d.profit)} sin IGV${d.units_without_cost ? " (faltan costos)" : ""}`,
    ...d.payments.map((p) => `• ${methodLabel(p.method)}: ${soles(p.total)}`),
    c && `Debía haber ${soles(c.expected)} en efectivo y contaste ${soles(c.counted)}. ${verdict(Number(c.difference))}.`,
    c?.note && `Nota: ${c.note}`,
    d.test_mode && "Incluye comprobantes de prueba.",
  ]
    .filter(Boolean)
    .join("\n");
}
