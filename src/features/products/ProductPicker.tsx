"use client";

import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Camera, ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { DialogLoading, useOpenedOnce } from "@/components/ui/lazyDialog";
import { exactMatch, filterProducts, useTillCatalog } from "@/features/pos/useTillCatalog";
import { useApi } from "@/hooks/useApi";
import { soles } from "@/lib/format";
import { ApiError } from "@/services/api/client";
import { posApi } from "@/services/api/pos";
import type { CatalogProduct } from "@/types/pos";
import type { ProductOption } from "@/types/product-option";

const CameraScannerModal = dynamic(() => import("@/features/pos/CameraScannerModal").then((m) => m.CameraScannerModal), { ssr: false, loading: DialogLoading });

const SHOWN = 30;
const byTouch = () => window.matchMedia("(pointer: coarse)").matches;
export const stockLabel = (stock: number) => (stock <= 0 ? "no queda" : stock === 1 ? "queda 1" : `quedan ${stock}`);
const toOption = (p: CatalogProduct): ProductOption => ({ id: p.id, name: p.name, price: Number(p.unit_price) > 0 ? Number(p.unit_price).toFixed(2) : "", stock: p.stock_on_hand });

interface ProductPickerProps {
  open: boolean;
  onClose: () => void;
  companyId: string;
  /** Adds it and says what happened («Jean azul: 2»). The dialog stays open for the next one. */
  onPick: (product: ProductOption) => string;
  /** Offered when no product has that code or name. */
  onNew?: (typed: { name: string; barcode: string }) => void;
}

/** Finds products the shop already has: with the camera on a phone; typing, or with a USB reader (which types the code and presses Enter), anywhere. */
export function ProductPicker(props: ProductPickerProps) {
  return (
    <Modal open={props.open} onClose={props.onClose} title="Productos de tu inventario" size="md" footer={<Button onClick={props.onClose}>Listo</Button>}>
      {props.open && <Picker {...props} />}
    </Modal>
  );
}

function Picker({ companyId, onPick, onNew }: ProductPickerProps) {
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const query = useDeferredValue(text.trim());
  const catalog = useTillCatalog(companyId, "");
  // The list holds the first 200; with more, the rest is looked for in the server.
  const beyond = useApi(() => (catalog.truncated && query.length > 1 ? posApi.catalog(companyId, query, SHOWN) : Promise.resolve(null)), [companyId, catalog.truncated, query]);
  const found = (beyond.data && query ? beyond.data : filterProducts(catalog.products, query, "")).slice(0, SHOWN);
  const [said, setSaid] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const cameraLoaded = useOpenedOnce(camera);

  const pick = (product: CatalogProduct) => {
    setSaid(onPick(toOption(product)));
    setMissing(null);
    setProblem(null);
    setText("");
    if (!byTouch()) field.current?.focus();
  };

  /** A whole code, from the reader or the camera; or what was typed, when it can only be one. */
  const enter = async (value: string) => {
    const code = value.trim();
    if (!code) return;
    setSaid(null);
    setProblem(null);
    const here = exactMatch(catalog.products, code) ?? null;
    if (here) return pick(here);
    try {
      return pick(await posApi.lookup(companyId, code));
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 404)) {
        setProblem(err instanceof Error ? err.message : "No se pudo buscar. Inténtalo de nuevo.");
        return;
      }
    }
    const named = filterProducts(catalog.products, code, "");
    if (named.length === 1) return pick(named[0]);
    setText(code);
    if (!named.length) setMissing(code);
    // Selected, so the next code replaces this one instead of being written after it.
    if (!byTouch()) requestAnimationFrame(() => field.current?.select());
  };

  const latest = useRef(enter);
  useEffect(() => {
    latest.current = enter;
  });
  const scanned = useCallback((code: string) => {
    setCamera(false);
    void latest.current(code);
  }, [setCamera]);
  const isCode = !!missing && /^\d{6,}$/.test(missing);

  return (
    <div className="flex flex-col gap-4">
      <Button size="lg" onClick={() => setCamera(true)} className="hidden h-14 text-[16px] pointer-coarse:flex">
        <Camera aria-hidden className="h-5 w-5" /> Escanear con la cámara
      </Button>
      <TextField
        ref={field}
        data-autofocus={typeof window !== "undefined" && !byTouch() ? "" : undefined}
        autoFocus={typeof window !== "undefined" && !byTouch()}
        label="Código de barras o nombre"
        hint="Con un lector, solo escanea: se agrega al instante."
        prefix={<ScanBarcode aria-hidden className="h-5 w-5" />}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setMissing(null);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          void enter(e.currentTarget.value);
        }}
      />
      <div aria-live="polite" className="empty:hidden">
        {said && <p className="rounded-xl bg-success-soft px-4 py-3 text-[15px] font-semibold text-success">{said}</p>}
        {missing && (
          <div className="flex flex-col items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-[15px]">
            <p>«{missing}» no está en tu inventario.</p>
            {onNew && (
              <Button variant="secondary" onClick={() => onNew({ name: isCode ? "" : missing, barcode: isCode ? missing : "" })}>
                Crear producto nuevo
              </Button>
            )}
          </div>
        )}
      </div>
      {(problem ?? catalog.error) && (
        <p role="alert" className="text-[14px] text-danger">
          {problem ?? catalog.error}
        </p>
      )}
      {catalog.loading ? (
        <p className="text-[14px] text-text-muted">Cargando tus productos…</p>
      ) : !catalog.products.length && !catalog.error ? (
        <p className="text-[15px] text-text-secondary">Todavía no tienes productos en tu inventario.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {found.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => pick(p)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:bg-surface-muted">
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[15px] font-semibold">{p.name}</span>
                  <span className="block text-[13px] text-text-muted">{stockLabel(p.stock_on_hand)}</span>
                </span>
                <span className="shrink-0 font-mono text-[15px]">{soles(p.unit_price)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {cameraLoaded && <CameraScannerModal open={camera} onClose={() => setCamera(false)} onDetected={scanned} />}
    </div>
  );
}
