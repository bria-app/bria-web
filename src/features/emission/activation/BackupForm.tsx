"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { emissionApi } from "@/services/api/emission";

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** The month's signed files and SUNAT's answers in one .zip, to keep outside bria. */
export function BackupForm({ companyId }: { companyId: string }) {
  const [month, setMonth] = useState(thisMonth);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    const [year, number] = month.split("-").map(Number);
    if (!year || !number) return setError("Elige el mes.");
    setBusy(true);
    setError(null);
    try {
      const url = URL.createObjectURL(await emissionApi.backup(companyId, year, number));
      const link = document.createElement("a");
      link.href = url;
      link.download = `comprobantes-${month}.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo descargar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="text-[15px] text-text-secondary">Los comprobantes del mes y las constancias de SUNAT. Descárgalos cada mes y guárdalos en otro lugar.</p>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-text-secondary">
        Mes
        <input
          type="month"
          value={month}
          max={thisMonth()}
          onChange={(e) => setMonth(e.target.value)}
          className="h-12 min-w-0 rounded-xl border border-border bg-surface px-3.5 text-[15px] font-normal text-text-primary"
        />
      </label>
      {error && (
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
      )}
      <Button variant="secondary" size="lg" loading={busy} onClick={download}>
        Descargar
      </Button>
    </>
  );
}
