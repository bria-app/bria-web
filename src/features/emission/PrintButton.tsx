"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { printComprobante, savedPaper, savePaper, type Paper } from "./print";

const PAPERS: { value: "80" | "58"; label: string }[] = [
  { value: "80", label: "80 mm" },
  { value: "58", label: "58 mm" },
];

/** Prints one comprobante. The width of the paper is remembered on this device. */
export function PrintButton({ companyId, documentId, onError }: { companyId: string; documentId: string; onError: (message: string) => void }) {
  const [paper, setPaper] = useState<Paper>(savedPaper);
  const [busy, setBusy] = useState(false);
  const print = async () => {
    setBusy(true);
    try {
      await printComprobante(companyId, documentId, paper);
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo preparar la impresión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="lg" loading={busy} onClick={() => void print()} className="h-14 flex-1 text-[16px]">
        <Printer aria-hidden className="h-5 w-5" /> Imprimir
      </Button>
      <Segmented<"80" | "58">
        label="Ancho del papel"
        size="sm"
        value={String(paper) as "80" | "58"}
        onChange={(v) => {
          const next = Number(v) as Paper;
          setPaper(next);
          savePaper(next);
        }}
        options={PAPERS}
      />
    </div>
  );
}
