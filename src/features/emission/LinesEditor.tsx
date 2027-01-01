"use client";

import { useState } from "react";
import { Package, Plus, ScanBarcode, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { ProductPicker, stockLabel } from "@/features/products/ProductPicker";
import { MaybeWord, withMeant } from "@/features/vocabulary/MaybeWord";
import { soles } from "@/lib/format";
import { addProduct, cleanDecimal, emptyLine, isBlank, lineTotal, type DraftLine, type Frequent } from "./draft";

interface LinesEditorProps {
  companyId: string | null;
  lines: DraftLine[];
  frequent: Frequent[];
  onChange: (lines: DraftLine[]) => void;
}

/**
 * What was sold. Free text unless she says it is a product of her inventory: then it brings its price
 * and, once issued for real, its units go out. A card per product on a phone; one row where there is room.
 */
export function LinesEditor({ companyId, lines, frequent, onChange }: LinesEditorProps) {
  // Typing a price or a quantity settles that line by hand: its pending question goes away.
  const set = (key: number, patch: Partial<DraftLine>) =>
    onChange(lines.map((l) => (l.key === key ? { ...l, ...patch, choice: "description" in patch ? l.choice : null } : l)));
  const [picking, setPicking] = useState(false);
  const add = (item: Frequent) =>
    onChange([...lines.filter((l) => !isBlank(l)), { ...emptyLine(), description: item.description, price: item.price, product: item.productId ? { id: item.productId, name: item.description, stock: null } : null }]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 md:gap-0 md:rounded-2xl md:border md:border-border md:bg-surface">
        {lines.map((line, i) => (
          <div
            key={line.key}
            className="grid grid-cols-[84px_minmax(0,1fr)] items-end gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-[minmax(0,1fr)_84px_140px_104px_44px] md:rounded-none md:border-x-0 md:border-b-0 md:bg-transparent md:py-3 md:first:border-t-0"
          >
            <TextField
              label={lines.length > 1 ? `Producto ${i + 1}` : "Producto o servicio"}
              value={line.description}
              maxLength={250}
              autoComplete="off"
              placeholder="Ej. Jean azul talla 30"
              onChange={(e) => set(line.key, { description: e.target.value, maybe: null })}
              className="col-span-2 md:col-span-1"
            />
            <TextField
              label="Cantidad"
              inputMode="decimal"
              autoComplete="off"
              value={line.quantity}
              onFocus={(e) => e.target.select()}
              onChange={(e) => set(line.key, { quantity: cleanDecimal(e.target.value, 3) })}
              className="[&_input]:font-mono"
            />
            <TextField
              label="Precio de cada uno"
              inputMode="decimal"
              autoComplete="off"
              prefix="S/"
              placeholder={line.choice ? "Elige" : "0.00"}
              value={line.price}
              onChange={(e) => set(line.key, { price: cleanDecimal(e.target.value, 2) })}
              className="[&_input]:font-mono"
            />
            <p className="flex h-11 items-center whitespace-nowrap text-[15px] text-text-secondary md:h-12 md:justify-end">
              <span className="md:sr-only">Suma&nbsp;</span>
              <span className="font-mono font-semibold text-text-primary">{soles(lineTotal(line))}</span>
            </p>
            <button
              type="button"
              aria-label={`Quitar ${line.description || "producto"}`}
              disabled={lines.length === 1 && isBlank(line)}
              onClick={() => onChange(lines.length > 1 ? lines.filter((l) => l.key !== line.key) : [emptyLine()])}
              className="grid h-11 w-11 place-items-center justify-self-end rounded-xl text-text-muted hover:bg-surface-muted hover:text-danger disabled:invisible md:h-12"
            >
              <Trash2 aria-hidden className="h-[18px] w-[18px]" />
            </button>
            {line.maybe && (
              <MaybeWord
                maybe={line.maybe}
                onYes={() => set(line.key, { description: withMeant(line.description, line.maybe!), maybe: null })}
                onNo={() => onChange(lines.map((l) => (l.key === line.key ? { ...l, maybe: null } : l)))}
              />
            )}
            {line.product && (
              <p className="col-span-full flex min-h-11 items-center gap-2 rounded-xl bg-surface-muted pl-3.5 text-[14px] text-text-secondary">
                <Package aria-hidden className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 break-words py-1.5">
                  De tu inventario: <strong className="text-text-primary">{line.product.name}</strong>
                  {line.product.stock !== null && ` · ${stockLabel(line.product.stock)}`}
                </span>
                <button type="button" aria-label={`${line.product.name} no es de mi inventario`} title="No usar mi inventario" onClick={() => onChange(lines.map((l) => (l.key === line.key ? { ...l, product: null } : l)))} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:text-danger">
                  <X aria-hidden className="h-4 w-4" />
                </button>
              </p>
            )}
            {!line.product && !!line.options?.length && (
              <div className="col-span-full flex flex-col gap-2 rounded-xl bg-surface-muted p-3.5">
                <p className="text-[14px] font-semibold">¿Es uno de estos de tu inventario?</p>
                <div className="flex flex-wrap gap-2">
                  {line.options.map((o) => (
                    <button key={o.id} type="button" onClick={() => onChange(lines.map((l) => (l.key === line.key ? { ...l, product: o, options: [], price: l.price || (l.choice ? "" : o.price) } : l)))} className="min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2 text-left text-[14px]">
                      <span className="font-semibold">{o.name}</span> <span className="text-text-secondary">{stockLabel(o.stock)}</span>
                    </button>
                  ))}
                  <button type="button" onClick={() => onChange(lines.map((l) => (l.key === line.key ? { ...l, options: [] } : l)))} className="min-h-11 px-3 text-[14px] font-semibold text-accent-text">
                    Ninguno
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={lines.length >= 50} onClick={() => onChange([...lines, emptyLine()])} className="w-full sm:w-auto">
          <Plus aria-hidden className="h-4 w-4" /> Agregar otro
        </Button>
        <Button variant="secondary" disabled={lines.length >= 50 || !companyId} onClick={() => setPicking(true)} className="w-full sm:w-auto">
          <ScanBarcode aria-hidden className="h-4 w-4" /> Es un producto que ya tengo
        </Button>
        {frequent.map((item) => (
          <button
            key={item.description}
            type="button"
            aria-label={`Agregar ${item.description}`}
            onClick={() => add(item)}
            className="flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-surface-muted px-3.5 py-2 text-left text-[14px] text-text-primary"
          >
            <span className="truncate">{item.description}</span>
            <span className="shrink-0 font-mono text-text-secondary">{soles(item.price)}</span>
          </button>
        ))}
      </div>
      {companyId && (
        <ProductPicker
          open={picking}
          onClose={() => setPicking(false)}
          companyId={companyId}
          onPick={(product) => {
            const next = addProduct(lines, product);
            onChange(next);
            return `Agregado: ${product.name} (${next.find((l) => l.product?.id === product.id)?.quantity})`;
          }}
        />
      )}
    </div>
  );
}
