"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, Mic, PackagePlus, ScanBarcode, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { learnFrom } from "@/features/vocabulary/learn";
import { MaybeWord, withMeant } from "@/features/vocabulary/MaybeWord";
import { useWakeBria } from "@/features/assistant/AssistantProvider";
import { ProductPicker, stockLabel } from "@/features/products/ProductPicker";
import { useCompanyId } from "@/hooks/useCompanyId";
import { useUnsaved } from "@/hooks/useUnsaved";
import { soles } from "@/lib/format";
import { stockApi } from "@/services/api/inventory";
import type { Arrived } from "@/types/inventory";
import { onArrivals, takeArrivals } from "./arrivals";
import { addProduct, arrivalProblem, cleanDecimal, fromArrival, newProductLine, newRequestId, profitEach, toBody, totalCost, units, type ArrivalLine } from "./lines";

/** «Llegó mercadería»: say it, scan it or look for it; check the quantities; add them. Nothing is added before that. */
export function ArrivalScreen() {
  const companyId = useCompanyId();
  const wake = useWakeBria();
  const toast = useToast();
  const [lines, setLines] = useState<ArrivalLine[]>([]);
  // Belongs to these lines: a retry after a lost connection must not add them twice.
  const [requestId, setRequestId] = useState(newRequestId);
  const [picking, setPicking] = useState<{ replaces: number | null } | null>(null);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Arrived[] | null>(null);
  useUnsaved(lines.length > 0);

  const change = (next: (lines: ArrivalLine[]) => ArrivalLine[]) => {
    setLines(next);
    setRequestId(newRequestId());
    setDone(null);
    setError(null);
  };
  const set = (key: number, patch: Partial<ArrivalLine>) => change((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  useEffect(() => {
    const take = () => {
      const told = takeArrivals();
      if (told.length) change((all) => [...all, ...told.map(fromArrival)]);
    };
    take();
    return onArrivals(take);
  }, []);

  const problem = arrivalProblem(lines);
  const count = units(lines);
  const cost = totalCost(lines);
  const save = async () => {
    setTried(true);
    if (problem || !companyId || sending) return;
    setSending(true);
    setError(null);
    try {
      const arrived = await stockApi.receive(companyId, { request_id: requestId, lines: toBody(lines) });
      void learnFrom(companyId, lines.map((l) => ({ heard: l.product ? "" : l.heard, final: l.name }))).then((told) => told && toast(told));
      change(() => []);
      setDone(arrived);
      setTried(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader title="Llegó mercadería" description="Dilo, escanéalo o búscalo. Se suma a tu inventario cuando confirmas." />

      {done && (
        <section role="status" className="flex flex-col gap-3 rounded-2xl bg-success-soft p-5">
          <p className="flex items-center gap-2 text-[18px] font-bold text-success">
            <CircleCheck aria-hidden className="h-6 w-6" /> Listo, ya está en tu inventario
          </p>
          <ul className="flex flex-col gap-1 text-[15px]">
            {done.map((d, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span className="min-w-0 break-words">{d.name}</span>
                <span className="shrink-0 font-mono">
                  +{d.added} · hay {d.stock}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/inventory" className="btn btn-secondary h-11 w-fit px-4 text-sm">
            Ver inventario
          </Link>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {wake && (
          <Button size="lg" onClick={wake} className="h-16 text-[16px] sm:col-span-2">
            <Mic aria-hidden className="h-6 w-6" /> Decirle a bria qué llegó
          </Button>
        )}
        <Button variant="secondary" size="lg" className="h-14" disabled={!companyId} onClick={() => setPicking({ replaces: null })}>
          <ScanBarcode aria-hidden className="h-5 w-5" /> Escanear o buscar
        </Button>
        <Button variant="secondary" size="lg" className="h-14" onClick={() => change((all) => [...all, newProductLine("", "", "1")])}>
          <PackagePlus aria-hidden className="h-5 w-5" /> Es un producto nuevo
        </Button>
      </div>
      {!lines.length && !done && <p className="text-[15px] text-text-secondary">Por ejemplo: «me llegaron 20 jeans azules a 45 cada uno y una docena de polos por 240».</p>}

      <ul className="flex flex-col gap-3">
        {lines.map((l) => (
          <li key={l.key} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
            <Which line={l} onSet={(patch) => set(l.key, patch)} onSearch={() => setPicking({ replaces: l.key })} />
            <div className="flex items-end gap-3">
              <TextField
                label="Llegaron"
                inputMode="numeric"
                autoComplete="off"
                value={l.quantity}
                onFocus={(e) => e.target.select()}
                onChange={(e) => set(l.key, { quantity: e.target.value.replace(/\D/g, "").slice(0, 5) })}
                className="w-24 [&_input]:font-mono"
              />
              <TextField
                label="Te costó cada uno"
                prefix="S/"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Opcional"
                value={l.cost}
                onFocus={(e) => e.target.select()}
                onChange={(e) => set(l.key, { cost: cleanDecimal(e.target.value, 2) })}
                className="max-w-44 flex-1 [&_input]:font-mono"
              />
              <button type="button" aria-label={`Quitar ${l.product?.name || l.name || "producto"}`} onClick={() => change((all) => all.filter((x) => x.key !== l.key))} className="ml-auto grid h-12 w-11 place-items-center rounded-xl text-text-muted hover:bg-surface-muted hover:text-danger">
                <Trash2 aria-hidden className="h-[18px] w-[18px]" />
              </button>
            </div>
            <Outcome line={l} />
          </li>
        ))}
      </ul>

      {lines.length > 0 && (
        <div className="flex flex-col gap-3">
          {((tried && problem) || error) && (
            <p role="alert" className="text-[14px] font-semibold text-danger">
              {(tried && problem) || error}
            </p>
          )}
          {cost !== null && (
            <p className="flex items-baseline justify-between text-[15px] text-text-secondary">
              Todo te costó <span className="font-mono text-[18px] font-semibold text-text-primary">{soles(cost)}</span>
            </p>
          )}
          <Button size="lg" loading={sending} onClick={() => void save()} className="h-14 text-[16px]">
            {count ? `Sumar ${count} ${count === 1 ? "unidad" : "unidades"} al inventario` : "Sumar al inventario"}
          </Button>
        </div>
      )}
      <p className="text-[14px] text-text-muted">
        ¿Tienes la factura del proveedor?{" "}
        <Link href="/purchases/new" className="font-semibold text-accent-text">
          Regístrala en Compras
        </Link>{" "}
        para descontar el IGV del costo.
      </p>

      {companyId && (
        <ProductPicker
          open={!!picking}
          onClose={() => setPicking(null)}
          companyId={companyId}
          onPick={(product) => {
            if (picking && picking.replaces !== null) {
              set(picking.replaces, { product, options: [] });
              setPicking(null);
              return product.name;
            }
            const next = addProduct(lines, product);
            change(() => next);
            return `${product.name}: ${next.find((l) => l.product?.id === product.id)?.quantity}`;
          }}
          onNew={({ name, barcode }) => {
            if (picking && picking.replaces !== null) set(picking.replaces, { product: null, options: [], ...(name && { name }), ...(barcode && { barcode }) });
            else change((all) => [...all, newProductLine(name, barcode, "1")]);
            setPicking(null);
          }}
        />
      )}
    </div>
  );
}

/** How many there will be and what each one leaves, once there is enough to tell. */
function Outcome({ line: l }: { line: ArrivalLine }) {
  const profit = profitEach(l);
  const stock = l.product && Number(l.quantity) > 0 ? l.product.stock + Number(l.quantity) : null;
  if (stock === null && profit === null) return null;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-text-secondary">
      {stock !== null && (
        <span>
          Tendrás <span className="font-mono font-semibold text-text-primary">{stock}</span>
        </span>
      )}
      {profit !== null &&
        (profit > 0 ? (
          <span>
            Ganas <span className="font-mono font-semibold text-success">{soles(profit)}</span> en cada uno, sin IGV
          </span>
        ) : (
          <span className="font-semibold text-danger">A ese precio no ganas: pierdes {soles(-profit)} en cada uno, sin IGV</span>
        ))}
    </p>
  );
}

const LINK = "min-h-11 text-left text-[14px] font-semibold text-accent-text";

/** Which product a line is: found, one of a few, or a new one to create. */
function Which({ line: l, onSet, onSearch }: { line: ArrivalLine; onSet: (patch: Partial<ArrivalLine>) => void; onSearch: () => void }) {
  if (l.product) {
    return (
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-[17px] font-bold">{l.product.name}</p>
          <p className="text-[14px] text-text-muted">En tu inventario {stockLabel(l.product.stock)}</p>
        </div>
        <button type="button" onClick={onSearch} className={LINK}>
          No es este
        </button>
      </div>
    );
  }
  if (l.options.length) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-[16px] font-bold">¿Cuál es «{l.name}»?</p>
        {l.options.map((o) => (
          <button key={o.id} type="button" onClick={() => onSet({ product: o, options: [] })} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-surface-muted px-4 py-2 text-left text-[15px]">
            <span className="min-w-0 break-words font-semibold">{o.name}</span>
            <span className="shrink-0 text-text-secondary">{stockLabel(o.stock)}</span>
          </button>
        ))}
        <div className="flex flex-wrap gap-x-5">
          <button type="button" onClick={onSearch} className={LINK}>
            Buscar otro
          </button>
          <button type="button" onClick={() => onSet({ options: [] })} className={LINK}>
            Es uno nuevo
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[16px] font-bold">Producto nuevo</p>
        <button type="button" onClick={onSearch} className={LINK}>
          Ya lo tengo
        </button>
      </div>
      <TextField label="Nombre" autoComplete="off" maxLength={250} placeholder="Ej. Jean azul talla 30" value={l.name} onChange={(e) => onSet({ name: e.target.value, maybe: null })} />
      {l.maybe && <MaybeWord maybe={l.maybe} onYes={() => l.maybe && onSet({ name: withMeant(l.name, l.maybe), maybe: null })} onNo={() => onSet({ maybe: null })} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Lo vendes a" prefix="S/" inputMode="decimal" autoComplete="off" placeholder="0.00" value={l.price} onChange={(e) => onSet({ price: cleanDecimal(e.target.value, 2) })} className="[&_input]:font-mono" />
        <TextField label="Código de barras" hint="Opcional" autoComplete="off" maxLength={64} value={l.barcode} onChange={(e) => onSet({ barcode: e.target.value })} className="[&_input]:font-mono" />
      </div>
    </div>
  );
}
