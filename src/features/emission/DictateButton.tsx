"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, PencilLine, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { emissionApi } from "@/services/api/emission";
import type { CurrentSale, Dictation } from "@/types/emission";
import { MAX_SECONDS, useRecorder } from "@/hooks/useRecorder";
import { useAskBria } from "@/features/assistant/AssistantProvider";
import { onSale, takeSale } from "./dictatedSale";
import { useSpaceKey } from "@/hooks/useSpaceKey";

interface DictateButtonProps {
  companyId: string;
  /** What is already written, or null. A new note replaces it, unless she chooses to correct it. */
  current: CurrentSale | null;
  /** A new sale starts over the written one: clear it. */
  onStartOver: () => void;
  /** The new recording was thrown away or not understood: bring the written one back. */
  onKeep: () => void;
  onDictated: (dictation: Dictation) => void;
  /** Starts listening as soon as it appears. */
  autoStart?: boolean;
}

const KEY = "hidden shrink-0 rounded-md border border-current px-2 py-0.5 text-[12px] font-medium lg:inline";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Like sending a voice note: tap, say the sale, tap again. Each note is a new sale, or a correction
 * of the written one through its own button. It fills the form; it never issues. */
export function DictateButton({ companyId, current, onStartOver, onKeep, onDictated, autoStart = false }: DictateButtonProps) {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What this note corrects; null when it is a new sale.
  const correcting = useRef<CurrentSale | null>(null);
  const [replacing, setReplacing] = useState(false);

  const askBria = useAskBria();

  /** `audio`: what was just recorded here, in case it is not a sale but something for bria. */
  const read = async (sale: Promise<Dictation>, audio?: Blob) => {
    setReading(true);
    setError(null);
    try {
      const dictation = await sale;
      if (!dictation.other) return onDictated(dictation);
      onKeep();
      if (audio && askBria) askBria(audio);
      else setError("No escuché una venta. Inténtalo otra vez o escríbela.");
    } catch (err) {
      onKeep();
      setError(err instanceof Error ? err.message : "No se pudo leer el audio. Inténtalo otra vez.");
    } finally {
      setReading(false);
      setReplacing(false);
    }
  };
  const recorder = useRecorder((audio) => void read(emissionApi.dictate(companyId, { audio }, correcting.current), audio));

  // A sale told to bria, here or on another screen.
  const latest = useRef(read);
  useEffect(() => {
    latest.current = read;
  });
  useEffect(() => {
    const take = () => {
      const sale = takeSale();
      if (sale) void latest.current(sale);
    };
    take();
    return onSale(take);
  }, []);
  const recording = recorder.state === "recording";
  const begin = async (correct: boolean) => {
    setError(null);
    correcting.current = correct ? current : null;
    const over = !correct && !!current;
    if (!(await recorder.start())) return;
    setReplacing(over);
    if (over) onStartOver();
  };
  const cancel = () => {
    recorder.cancel();
    setReplacing(false);
    onKeep();
  };
  const problem = recorder.error ?? error;

  // Space is this button: once to talk, again to finish. Or hold it while talking.
  useSpaceKey({
    press: () => {
      if (recording) recorder.stop();
      else if (!reading && recorder.state === "idle") void begin(false);
    },
    release: () => recording && recorder.stop(),
  });
  const first = useRef(() => void begin(false));
  useEffect(() => {
    if (!autoStart) return;
    const timer = window.setTimeout(() => first.current());
    return () => window.clearTimeout(timer);
  }, [autoStart]);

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
          {replacing && <p className="text-[14px]">Venta nueva: borré la anterior. Si cancelas, vuelve.</p>}
          <Button size="lg" onClick={recorder.stop} className="h-16 text-[18px]">
            <Square aria-hidden className="h-5 w-5 fill-current" /> Listo
            <kbd aria-hidden className={KEY}>Espacio</kbd>
          </Button>
          <button type="button" onClick={cancel} className="min-h-11 text-[14px] font-semibold opacity-80">
            Cancelar
          </button>
        </div>
      ) : (
        <>
        <button
          type="button"
          disabled={reading || recorder.state === "starting"}
          aria-busy={reading || undefined}
          onClick={() => void begin(false)}
          className="flex min-h-20 items-center gap-4 rounded-2xl bg-primary px-5 py-4 text-left text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-70"
        >
          {reading ? <Loader2 aria-hidden className="h-8 w-8 shrink-0 animate-spin" /> : <Mic aria-hidden className="h-8 w-8 shrink-0" />}
          <span className="min-w-0">
            <span className="block text-[18px] font-bold">{reading ? "Ordenando lo que dijiste…" : current ? "Dictar otra venta" : "Dictar la venta"}</span>
            {!reading && <span className="block text-[14px]">{current ? "Borra lo que está escrito y empieza de nuevo" : "Ej. «Boleta para Rosa, dos jeans a 90 cada uno»"}</span>}
          </span>
          {!reading && <kbd aria-hidden className={cn("ml-auto", KEY)}>Espacio</kbd>}
        </button>
        {current && !reading && (
          <Button variant="secondary" size="lg" disabled={recorder.state === "starting"} onClick={() => void begin(true)}>
            <PencilLine aria-hidden className="h-5 w-5" /> Corregir o agregar hablando
          </Button>
        )}
        </>
      )}
      {problem && !recording && !reading && (
        <p role="alert" className="text-[14px] text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
