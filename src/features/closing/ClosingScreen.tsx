"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DataState } from "@/components/ui/DataState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaymentChoice } from "@/features/pos/PaymentChoice";
import { useApi } from "@/hooks/useApi";
import { useCompanyId } from "@/hooks/useCompanyId";
import { useReloadOn } from "@/hooks/useReloadOn";
import { soles } from "@/lib/format";
import { limaDate, longDate, shiftDate } from "@/lib/lima";
import { missingCostNote } from "@/lib/missingCost";
import { closingApi } from "@/services/api/closing";
import { emissionApi } from "@/services/api/emission";
import { SALES_CHANGED } from "@/services/api/pos";
import { companiesApi } from "@/services/api/resources";
import type { DaySales } from "@/types/closing";
import type { PaymentMethod } from "@/types/pos";
import { DrawerCount } from "./DrawerCount";
import { dayText, methodLabel, salesCount } from "./summary";

const CARD = "flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5";
const ARROW = "grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface text-text-secondary hover:bg-surface-muted disabled:opacity-40";

/** «Cierre del día»: what was sold, how it was paid, and whether the cash in the drawer adds up. */
export function ClosingScreen() {
  const companyId = useCompanyId();
  const today = limaDate(new Date());
  const [day, setDay] = useState(today);
  const loaded = useApi(() => (companyId ? closingApi.day(companyId, day) : Promise.resolve(null)), [companyId, day]);
  const company = useApi(() => (companyId ? companiesApi.get(companyId) : Promise.resolve(null)), [companyId]);
  // The answer to what was just saved, until the next load.
  const [saved, setSaved] = useState<DaySales | null>(null);
  const reload = () => {
    setSaved(null);
    loaded.reload();
  };
  useReloadOn(SALES_CHANGED, reload);
  const sales = saved?.day === day ? saved : loaded.data?.day === day ? loaded.data : null;

  const go = (next: string) => {
    setSaved(null);
    setDay(next);
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader title="Cierre del día" description="Cuánto vendiste, cómo te pagaron y si la caja cuadra." />
      <div className="flex items-center justify-between gap-3">
        <button type="button" aria-label="Día anterior" className={ARROW} onClick={() => go(shiftDate(day, -1))}>
          <ChevronLeft aria-hidden className="h-5 w-5" />
        </button>
        <p aria-live="polite" className="text-center text-[16px] font-semibold">
          {day === today ? `Hoy, ${longDate(day).toLowerCase()}` : longDate(day)}
        </p>
        <button type="button" aria-label="Día siguiente" className={ARROW} disabled={day >= today} onClick={() => go(shiftDate(day, 1))}>
          <ChevronRight aria-hidden className="h-5 w-5" />
        </button>
      </div>

      <DataState loading={loaded.loading && !sales} error={sales ? null : loaded.error} onRetry={loaded.reload}>
        {sales && companyId && (
          <>
            <Sold sales={sales} />
            {sales.unsaid.length > 0 && <Unsaid companyId={companyId} sales={sales} onSaid={reload} />}
            <DrawerCount key={`${day} ${sales.closing?.closed_at ?? ""}`} companyId={companyId} sales={sales} className={CARD} onSaved={setSaved} />
            {sales.closing && (
              <Button
                variant="secondary"
                size="lg"
                className="h-14"
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(dayText(sales, company.data?.name ?? ""))}`, "_blank", "noopener,noreferrer")}
              >
                <MessageCircle aria-hidden className="h-5 w-5" /> Enviar el resumen por WhatsApp
              </Button>
            )}
          </>
        )}
      </DataState>
    </div>
  );
}

function Sold({ sales: s }: { sales: DaySales }) {
  const missing = missingCostNote(s.profit, s.units_without_cost);
  return (
    <section aria-label="Lo que vendiste" className={CARD}>
      <div className="grid grid-cols-2 gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-text-muted">Vendiste</p>
          <p className="font-mono text-[clamp(20px,6.5vw,30px)] font-semibold leading-tight">{soles(s.total)}</p>
          <p className="text-[13px] text-text-muted">{s.sales ? salesCount(s.sales) : "Aún sin ventas"}</p>
        </div>
        <div className="min-w-0">
          <p className="text-[13px] text-text-muted">Ganaste</p>
          <p className="font-mono text-[clamp(20px,6.5vw,30px)] font-semibold leading-tight text-success">{s.profit === null ? "—" : soles(s.profit)}</p>
          <p className="text-[13px] text-text-muted">{missing ?? "Sin IGV, menos lo que te costó"}</p>
        </div>
      </div>
      {s.payments.length > 0 && (
        <ul aria-label="Cómo te pagaron" className="flex flex-col divide-y divide-border-soft border-t border-border">
          {s.payments.map((p) => (
            <li key={p.method} className="flex items-baseline justify-between gap-3 py-2.5 text-[15px]">
              <span>
                {methodLabel(p.method)} <span className="text-[13px] text-text-muted">· {salesCount(p.sales)}</span>
              </span>
              <span className="font-mono font-semibold">{soles(p.total)}</span>
            </li>
          ))}
        </ul>
      )}
      {s.test_mode && <p className="text-[13px] text-text-muted">Incluye boletas y facturas de prueba.</p>}
    </section>
  );
}

/** Comprobantes without their payment: until it is said, that cash may be missing from the count. */
function Unsaid({ companyId, sales, onSaid }: { companyId: string; sales: DaySales; onSaid: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const say = async (id: string, method: PaymentMethod | "") => {
    if (!method || busy) return;
    setBusy(true);
    setError(null);
    try {
      await emissionApi.setPayment(companyId, id, method);
      onSaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-labelledby="sin-pago" className="flex flex-col gap-4 rounded-2xl bg-warning-soft p-5">
      <h2 id="sin-pago" className="text-[16px] font-bold">
        ¿Cómo te {sales.unsaid.length === 1 ? "pagó" : "pagaron"}?
      </h2>
      {sales.unsaid.slice(0, 5).map((u) => (
        <div key={u.id} className="flex flex-col gap-2">
          <p className="flex justify-between gap-3 text-[15px]">
            <span className="min-w-0 break-words">
              {u.client_name || "Cliente sin nombre"} <span className="font-mono text-[13px] text-text-secondary">{u.number}</span>
            </span>
            <span className="shrink-0 font-mono font-semibold">{soles(u.total)}</span>
          </p>
          <PaymentChoice label={`Pago de ${u.number}`} value="" onChange={(method) => void say(u.id, method)} />
        </div>
      ))}
      {sales.unsaid.length > 5 && <p className="text-[14px] text-text-secondary">Y {sales.unsaid.length - 5} más después de estas.</p>}
      {error && (
        <p role="alert" className="text-[14px] font-semibold text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
