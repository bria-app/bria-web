"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DataState } from "@/components/ui/DataState";
import { TextField } from "@/components/ui/TextField";
import { SettingsBlock } from "@/features/settings/SettingsBlock";
import { useApi } from "@/hooks/useApi";
import { useCompanyId } from "@/hooks/useCompanyId";
import { vocabularyApi } from "@/services/api/vocabulary";

const errorOf = (err: unknown) => (err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");

/** What bria knows how to write: taught by correcting it, read from the inventory, or known by everybody. */
export function WordsSection({ canEdit }: { canEdit: boolean }) {
  const companyId = useCompanyId();
  const loaded = useApi(() => (companyId && canEdit ? vocabularyApi.list(companyId) : Promise.resolve(null)), [companyId, canEdit]);
  const [meant, setMeant] = useState("");
  const [heard, setHeard] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canEdit) return <SettingsBlock title="Marcas y palabras" hint="Solo el dueño y los administradores pueden ver esta parte." />;

  const run = async (what: string, action: () => Promise<unknown>) => {
    setBusy(what);
    setError(null);
    try {
      await action();
      loaded.reload();
      return true;
    } catch (err) {
      setError(errorOf(err));
      return false;
    } finally {
      setBusy(null);
    }
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    if (!meant.trim()) return setError("Escribe la marca o palabra.");
    if (await run("add", () => vocabularyApi.teach(companyId, meant.trim(), heard.trim()))) {
      setMeant("");
      setHeard("");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <SettingsBlock title="Marcas y palabras" hint="bria aprende sola cuando corriges lo que escuchó. También puedes enseñarle aquí.">
        <form onSubmit={add} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Marca o palabra" placeholder="Ej. Pieers" maxLength={80} autoComplete="off" value={meant} onChange={(e) => setMeant(e.target.value)} />
            <TextField label="bria la escucha como" hint="Opcional, si ya sabes cómo se equivoca." placeholder="Ej. pirs" maxLength={80} autoComplete="off" value={heard} onChange={(e) => setHeard(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="text-[14px] text-danger">
              {error}
            </p>
          )}
          <Button type="submit" loading={busy === "add"} className="self-start">
            Enseñarle
          </Button>
        </form>
        <DataState loading={loaded.loading && !loaded.data} error={loaded.data ? null : loaded.error} onRetry={loaded.reload}>
          {loaded.data && (
            <ul className="flex flex-col divide-y divide-border-soft border-t border-border">
              {loaded.data.words.length === 0 && <li className="py-4 text-[14px] text-text-secondary">Todavía no le has enseñado ninguna.</li>}
              {loaded.data.words.map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-1.5">
                  <p className="min-w-0 flex-1 break-words text-[15px]">
                    <strong>{w.meant}</strong>
                    {w.heard && <span className="text-text-secondary"> · cuando escucha «{w.heard}»</span>}
                  </p>
                  <button
                    type="button"
                    aria-label={`Olvidar ${w.meant}${w.heard ? `, escuchada como ${w.heard}` : ""}`}
                    disabled={busy !== null}
                    onClick={() => companyId && void run(w.id, () => vocabularyApi.forget(companyId, w.id))}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-text-muted hover:bg-surface-muted hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 aria-hidden className="h-[18px] w-[18px]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DataState>
      </SettingsBlock>
      {loaded.data && (
        <SettingsBlock title="Ya las conoce" hint="Salen de la columna «Marca» de tu inventario y de las marcas comunes en el Perú.">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            {loaded.data.from_inventory.length > 0 && <strong className="text-text-primary">{loaded.data.from_inventory.join(", ")}. </strong>}
            {loaded.data.common.join(", ")}.
          </p>
        </SettingsBlock>
      )}
    </div>
  );
}
