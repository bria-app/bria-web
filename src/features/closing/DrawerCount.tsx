"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { cleanDecimal } from "@/features/emission/draft";
import { dateTime, soles } from "@/lib/format";
import { round2 } from "@/lib/money";
import { cn } from "@/lib/utils";
import { closingApi } from "@/services/api/closing";
import type { DaySales } from "@/types/closing";
import { verdict } from "./summary";

interface DrawerCountProps {
  companyId: string;
  sales: DaySales;
  className: string;
  onSaved: (sales: DaySales) => void;
}

const typed = (value: string | undefined) => (value && Number(value) ? value : "");

/** The cash that should be there against the cash there is. The sum follows what is typed. */
export function DrawerCount({ companyId, sales, className, onSaved }: DrawerCountProps) {
  const kept = sales.closing;
  const [opening, setOpening] = useState(typed(kept?.opening));
  const [withdrawn, setWithdrawn] = useState(typed(kept?.withdrawn));
  const [counted, setCounted] = useState(kept?.counted ?? "");
  const [note, setNote] = useState(kept?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expected = round2(Number(opening) + Number(sales.cash_sales) - Number(withdrawn));
  const difference = counted === "" ? null : round2(Number(counted) - expected);
  const unchanged = !!kept && !kept.outdated && Number(opening) === Number(kept.opening) && Number(withdrawn) === Number(kept.withdrawn) && Number(counted) === Number(kept.counted) && note.trim() === kept.note;

  const save = async () => {
    if (counted === "") return setError("Escribe cuánto efectivo contaste.");
    setSaving(true);
    setError(null);
    const money = (value: string) => Number(value || 0).toFixed(2);
    try {
      onSaved(await closingApi.close(companyId, sales.day, { opening: money(opening), withdrawn: money(withdrawn), counted: money(counted), note }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
      setSaving(false);
    }
  };

  const field = (label: string, value: string, set: (value: string) => void, hint?: string) => (
    <TextField
      label={label}
      hint={hint}
      prefix="S/"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0.00"
      value={value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => set(cleanDecimal(e.target.value, 2).slice(0, 10))}
      className="[&_input]:font-mono"
    />
  );

  return (
    <section aria-labelledby="caja" className={className}>
      <div>
        <h2 id="caja" className="font-display text-[20px] font-bold tracking-[-0.02em]">
          ¿Cuadra la caja?
        </h2>
        <p className="text-[14px] text-text-secondary">Solo el efectivo. Yape, tarjeta y transferencias no se cuentan aquí.</p>
      </div>
      {kept?.outdated && (
        <p role="status" className="rounded-xl bg-warning-soft px-4 py-3 text-[14px]">
          Las ventas en efectivo cambiaron después del cierre. Cuenta otra vez y guárdalo.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          {field("Empezaste con", opening, setOpening, "El sencillo que había al abrir.")}
          {!kept && sales.previous && Number(sales.previous.counted) > 0 && Number(opening) !== Number(sales.previous.counted) && (
            <button type="button" onClick={() => setOpening(sales.previous?.counted ?? "")} className="min-h-11 self-start text-left text-[14px] font-semibold text-accent-text">
              Usar lo del último cierre: {soles(sales.previous.counted)}
            </button>
          )}
        </div>
        {field("Sacaste", withdrawn, setWithdrawn, "Para compras, pasajes o guardar.")}
      </div>
      <dl className="flex flex-col gap-1.5 rounded-xl bg-surface-soft px-4 py-3 text-[15px]">
        <div className="flex justify-between gap-3 text-text-secondary">
          <dt>Vendiste en efectivo</dt>
          <dd className="font-mono">{soles(sales.cash_sales)}</dd>
        </div>
        <div className="flex justify-between gap-3 font-semibold">
          <dt>Debe haber</dt>
          <dd className="font-mono">{soles(expected)}</dd>
        </div>
      </dl>
      {field("Contaste", counted, setCounted, "Todo el efectivo que hay ahora en la caja.")}
      {difference !== null && (
        <p
          role="status"
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-4 py-3.5 text-[18px] font-bold",
            difference === 0 ? "bg-success-soft text-success" : difference < 0 ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning",
          )}
        >
          {difference === 0 ? <CircleCheck aria-hidden className="h-6 w-6 shrink-0" /> : <CircleAlert aria-hidden className="h-6 w-6 shrink-0" />}
          {verdict(difference)}
        </p>
      )}
      <TextField label="Nota" hint="Opcional" maxLength={250} autoComplete="off" value={note} onChange={(e) => setNote(e.target.value)} />
      {error && (
        <p role="alert" className="text-[14px] font-semibold text-danger">
          {error}
        </p>
      )}
      {unchanged && kept ? (
        <p role="status" className="flex items-center gap-2 text-[15px] font-semibold text-success">
          <CircleCheck aria-hidden className="h-5 w-5" /> Día cerrado · {dateTime(kept.closed_at)}
        </p>
      ) : (
        <Button size="lg" loading={saving} onClick={() => void save()} className="h-14 text-[16px]">
          {kept ? "Guardar los cambios" : "Cerrar el día"}
        </Button>
      )}
    </section>
  );
}
