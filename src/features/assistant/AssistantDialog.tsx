"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Ask, ReadyQuestion } from "@/types/assistant";
import type { Message } from "./AssistantProvider";
import { BriaOrb, type OrbMood } from "./BriaOrb";
import { Breeze } from "./Breeze";
import { useVoiceLevel } from "./useVoiceLevel";

const READY: [ReadyQuestion, string][] = [
  ["sales_today", "¿Cuánto vendí hoy?"],
  ["sales_month", "¿Cuánto vendí este mes?"],
  ["top_month", "¿Qué se vende más?"],
  ["low_stock", "¿Qué me falta pedir?"],
];
const GLASS = "border border-white/15 bg-white/10 backdrop-blur-md transition-colors hover:bg-white/20";
const ICON = `grid h-12 w-12 place-items-center rounded-full ${GLASS}`;
/** How long bria takes to sink back below the screen; matches `.bria-stage[data-leaving]`. */
const LEAVE_MS = 420;

interface AssistantDialogProps {
  open: boolean;
  messages: Message[];
  state: "idle" | "starting" | "recording";
  stream: MediaStream | null;
  problem: string | null;
  thinking: boolean;
  speaking: boolean;
  sound: boolean;
  onSound: (on: boolean) => void;
  onTalk: () => void;
  onSilence: () => void;
  onAsk: (ask: Ask, said: string) => void;
  onClose: () => void;
}

/** bria awake: no window. A breeze surges from below with bria in it, over a dark ground that fades into the page, and the chat floats above. */
export function AssistantDialog(props: AssistantDialogProps) {
  const { open, messages, state, stream, problem, thinking, speaking, sound, onSound, onTalk, onSilence, onAsk, onClose } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  useVoiceLevel(stream, dialog, onSilence);
  // Still on stage while it leaves.
  const [gone, setGone] = useState(true);
  if (open && gone) setGone(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open) {
      if (!d.open) d.showModal();
      d.querySelector<HTMLElement>("[data-bria-talk]")?.focus({ preventScroll: true });
    }
    if (open || !d.open) return;
    const timer = setTimeout(() => {
      d.close();
      setGone(true);
    }, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "end" });
  }, [open, messages, thinking, state]);

  // The dark ground is as tall as the chat, no more.
  useEffect(() => {
    const box = chat.current;
    if (gone || !box) return;
    const fit = new ResizeObserver(() => dialog.current?.style.setProperty("--tall", `${box.offsetHeight}px`));
    fit.observe(box);
    return () => fit.disconnect();
  }, [gone]);

  const mood: OrbMood = thinking ? "thinking" : state !== "idle" ? "listening" : speaking ? "speaking" : "awake";
  const status = thinking
    ? "Buscando en tus datos…"
    : state === "recording"
      ? "Te escucho…"
      : state === "starting"
        ? "Abriendo el micrófono…"
        : messages.length
          ? "Tócame para preguntar otra cosa"
          : "Tócame y pregunta";

  return (
    <dialog
      ref={dialog}
      aria-label="Habla con bria"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target instanceof Element && e.target.hasAttribute("data-air")) onClose();
      }}
      data-mode="dark"
      data-air
      data-leaving={open ? undefined : ""}
      className="bria-stage"
    >
      {!gone && (
        <>
          <div aria-hidden className="bria-shade" />
          <Breeze mood={mood} leaving={!open} voice={dialog} at={place} />
          <div ref={chat} data-air className="bria-chat">
            <div role="log" aria-live="polite" data-air className="bria-log">
              {messages.length === 0 && (
                <div className="flex flex-col gap-1 text-center">
                  <p className="font-display text-[26px] font-bold leading-tight tracking-[-0.03em] sm:text-[32px]">¿Qué quieres saber?</p>
                  <p className="text-[16px]">Dilo como lo dirías en la tienda.</p>
                </div>
              )}
              {messages.map((m, i) => {
                const past = i < messages.length - 2;
                return m.from === "me" ? (
                  <p key={m.id} className={cn("said mt-5 break-words text-center text-[16px] text-accent-text first:mt-0", past && "opacity-60")}>
                    {m.text}
                  </p>
                ) : (
                  <div key={m.id} role={m.error ? "alert" : undefined} className={cn("said", past && "opacity-60")}>
                    <p className={cn("text-balance break-words text-center font-display font-semibold tracking-[-0.02em]", past ? "text-[17px]" : "text-[23px] leading-snug sm:text-[28px]", m.error && "text-warning")}>
                      {m.error ?? m.answer?.answer}
                    </p>
                    {!!m.answer?.rows.length && (
                      <dl className="mx-auto mt-4 flex max-w-[460px] flex-col gap-2 text-[16px]">
                        {m.answer.rows.map((r, n) => (
                          <div key={n} className="flex justify-between gap-4 border-b border-white/10 pb-2 last:border-0">
                            <dt className="min-w-0 break-words text-text-secondary">{r.label}</dt>
                            <dd className="shrink-0 font-mono">{r.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {m.answer?.link && (
                      <Link href={m.answer.link.href} onClick={onClose} className={cn("mx-auto mt-3 flex min-h-11 w-fit items-center rounded-full px-5 text-[15px] font-semibold", GLASS)}>
                        {m.answer.link.label}
                      </Link>
                    )}
                  </div>
                );
              })}
              <div ref={end} />
            </div>

            <div ref={place} data-air className="bria-place">
              <button type="button" aria-pressed={sound} aria-label="Responder en voz alta" title={sound ? "Responde en voz alta" : "Responde solo por escrito"} onClick={() => onSound(!sound)} className={ICON}>
                {sound ? <Volume2 aria-hidden className="h-5 w-5" /> : <VolumeX aria-hidden className="h-5 w-5" />}
              </button>
              <button type="button" data-bria-talk onClick={() => !thinking && state !== "starting" && onTalk()} aria-disabled={thinking || state === "starting"} aria-label={state === "recording" ? "Listo, responder" : "Hablar"} className="orb-button">
                <BriaOrb mood={mood} />
              </button>
              <button type="button" aria-label="Cerrar" onClick={onClose} className={ICON}>
                <X aria-hidden className="h-5 w-5" />
              </button>
            </div>

            <div data-air className="bria-controls">
              <p role="status" className="text-center text-[15px] font-semibold">
                {status}
                {state === "recording" && <span className="block text-[13px] font-normal text-text-secondary">Me detengo sola cuando termines.</span>}
              </p>
              {problem && state === "idle" && (
                <p role="alert" className="text-center text-[14px] text-danger">
                  {problem}
                </p>
              )}
              <div className="-mx-5 flex max-w-[calc(100%+2.5rem)] gap-2 self-stretch overflow-x-auto px-5 [scrollbar-width:none] sm:justify-center">
                {READY.map(([ready, label]) => (
                  <button key={ready} type="button" disabled={thinking} onClick={() => onAsk({ ready }, label)} className={cn("min-h-11 shrink-0 rounded-full px-4 text-[14px] font-semibold disabled:opacity-50", GLASS)}>
                    {label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const said = text.trim();
                  if (!said || thinking) return;
                  setText("");
                  onAsk({ text: said }, said);
                }}
                className="flex h-[52px] w-full max-w-[520px] items-center gap-2 rounded-full border border-white/15 bg-white/10 pl-5 pr-1.5 backdrop-blur-md focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20"
              >
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Escribe tu pregunta" placeholder="O escríbelo aquí" className="h-full w-0 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-text-secondary" />
                <button type="submit" aria-label="Preguntar" disabled={!text.trim() || thinking} className="grid h-10 w-10 place-items-center rounded-full bg-primary text-on-primary transition-opacity disabled:opacity-40">
                  <ArrowUp aria-hidden className="h-5 w-5" />
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
