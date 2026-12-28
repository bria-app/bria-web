"use client";

import { useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { emissionApi } from "@/services/api/emission";
import type { CurrentSale, Dictation } from "@/types/emission";
import { MAX_SECONDS, useRecorder } from "./useRecorder";

interface DictateButtonProps {
  companyId: string;
  /** What is already written: the next note adds to it or corrects it. */
  current: CurrentSale | null;
  onDictated: (dictation: Dictation) => void;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Like sending a voice note: tap, say the sale, tap again. It fills the form; it never issues. */
export function DictateButton({ companyId, current, onDictated }: DictateButtonProps) {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recorder = useRecorder(async (audio) => {
    setReading(true);
    setError(null);
    try {
      onDictated(await emissionApi.dictate(companyId, audio, current));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo leer el audio. Inténtalo otra vez.");
    } finally {
      setReading(false);
    }
  });
  const recording = recorder.state === "recording";
  const problem = recorder.error ?? error;

  return (
    <div className="flex flex-col gap-2">
      {recording ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-strong p-4 text-strong-foreground">
          <p role="status" className="flex items-center justify-between text-[16px] font-semibold">
            Te escucho…
            <span aria-hidden className="font-mono">
              {clock(recorder.seconds)} / {clock(MAX_SECONDS)}
            </span>
          </p>
          <Button size="lg" onClick={recorder.stop} className="h-16 text-[18px]">
            <Square aria-hidden className="h-5 w-5 fill-current" /> Listo
          </Button>
          <button type="button" onClick={recorder.cancel} className="min-h-11 text-[14px] font-semibold opacity-80">
            Cancelar
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={reading || recorder.state === "starting"}
          aria-busy={reading || undefined}
          onClick={() => {
            setError(null);
            void recorder.start();
          }}
          className="flex min-h-20 items-center gap-4 rounded-2xl bg-primary px-5 py-4 text-left text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-70"
        >
          {reading ? <Loader2 aria-hidden className="h-8 w-8 shrink-0 animate-spin" /> : <Mic aria-hidden className="h-8 w-8 shrink-0" />}
          <span className="min-w-0">
            <span className="block text-[18px] font-bold">{reading ? "Ordenando lo que dijiste…" : current ? "Agregar o corregir hablando" : "Dictar la venta"}</span>
            {!reading && <span className="block text-[14px]">{current ? "Ej. «El DNI es 45678912» o «quita la chompa»" : "Ej. «Boleta para Rosa, dos jeans a 90 cada uno»"}</span>}
          </span>
        </button>
      )}
      {problem && !recording && !reading && (
        <p role="alert" className="text-[14px] text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
