"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCompanyId } from "@/hooks/useCompanyId";
import { useRole } from "@/hooks/useRole";
import { useRecorder, microphoneInUse } from "@/hooks/useRecorder";
import { spaceOwner } from "@/hooks/useSpaceKey";
import { hasUnsaved } from "@/hooks/useUnsaved";
import { assistantApi } from "@/services/api/assistant";
import { emissionApi } from "@/services/api/emission";
import { sendSale } from "@/features/emission/dictatedSale";
import { sendArrivals } from "@/features/inventory/arrival/arrivals";
import type { Answer, Ask, AskedQuestion } from "@/types/assistant";
import { AssistantDialog } from "./AssistantDialog";
import { allowSpeech, hush, speak } from "./speak";

export type Message = { id: number; from: "me"; text: string } | { id: number; from: "bria"; answer?: Answer; error?: string };

const ROLES = ["owner", "admin", "analyst"];
/** Answers that are just «vamos»; the others stay on screen over the new page. */
const ONLY_GOES = ["open", "issue", "receive"];
/** Held this long, Space works like a walkie-talkie: letting go sends the question. */
const HOLD_MS = 600;
const WRITES = "input, textarea, select, [contenteditable='true']";
/** Where Space already means something: pressing that button, opening that link. */
const USES_SPACE = `${WRITES}, button, a, summary, video, audio, [role='button'], [role='tab'], [role='switch'], [role='checkbox'], [role='option'], [role='slider']`;

/** The same after a click: the focus stayed on that button, but she is not using the keyboard on it. */
const USES_SPACE_AFTER_CLICK = `${WRITES}, video, audio, [role='slider']`;

/** Opens bria listening, or null when this account cannot ask. */
const WakeContext = createContext<{ wake: () => void; hear: (audio: Blob) => void } | null>(null);
export const useWakeBria = () => useContext(WakeContext)?.wake ?? null;
/** Hands bria something already recorded that turned out to be for her. */
export const useAskBria = () => useContext(WakeContext)?.hear ?? null;

/** «Habla con bria», on every screen: Space (or its button) wakes it up, already listening. */
export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const companyId = useCompanyId();
  const { role, isAdmin } = useRole();
  const allowed = !!companyId && ROLES.includes(role ?? "");
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [sound, setSound] = useState(true);
  const previous = useRef<AskedQuestion | null>(null);
  const nextId = useRef(0);
  const opened = useRef(false);
  const busy = useRef(false);

  const pathname = usePathname();
  const router = useRouter();
  const here = useRef(pathname);
  useEffect(() => {
    here.current = pathname;
  });

  /** Goes to the screen of the answer, unless something here would be lost: then she decides. */
  const arrive = (answer: Answer, asked: Ask): Answer => {
    const { go } = answer;
    if (!go || !opened.current) return answer;
    const writes = answer.dictate && isAdmin && !!companyId && !("ready" in asked);
    if (writes) sendSale(emissionApi.dictate(companyId, asked, null));
    if (answer.arrivals.length) sendArrivals(answer.arrivals);
    const onlyGoes = ONLY_GOES.includes(String(answer.question.topic));
    if (here.current === go.href) {
      if (writes || answer.arrivals.length) {
        opened.current = false;
        setOpen(false);
        return answer;
      }
      if (!onlyGoes) return answer;
      return { ...answer, answer: `Ya estás en ${go.label}.${go.href === "/emitir" ? " Cierra este chat y toca «Dictar la venta»." : answer.question.topic === "receive" ? " Dime qué llegó y cuántos." : ""}` };
    }
    if (hasUnsaved()) {
      const warning = `Tienes algo sin terminar en esta pantalla. Si vas a ${go.label}, se borra.`;
      return { ...answer, answer: onlyGoes ? warning : `${answer.answer} ${warning}`, link: { label: `Ir a ${go.label} de todos modos`, href: go.href } };
    }
    router.push(go.href);
    // She only asked to go: bria steps aside and finishes the sentence from there.
    if (onlyGoes) {
      opened.current = false;
      setOpen(false);
    }
    return answer;
  };

  const ask = async (question: Ask, said: string) => {
    if (!companyId || busy.current) return;
    busy.current = true;
    const id = nextId.current;
    nextId.current += 2;
    if (said) setMessages((m) => [...m, { id, from: "me", text: said }]);
    setThinking(true);
    try {
      const told = await assistantApi.ask(companyId, question, previous.current);
      const wasOpen = opened.current;
      const answer = arrive(told, question);
      previous.current = answer.question;
      setMessages((m) => [
        ...m,
        ...(!said && answer.heard ? [{ id, from: "me" as const, text: answer.heard }] : []),
        { id: id + 1, from: "bria", answer },
      ]);
      // Said aloud only when she asked aloud, and bria is still in front of her.
      if ("audio" in question && sound && wasOpen) {
        void speak(answer.answer, (text) => assistantApi.voice(companyId, text), () => setSpeaking(true), () => setSpeaking(false));
      }
    } catch (err) {
      const error = err instanceof Error ? err.message : "No pude responder. Inténtalo otra vez.";
      setMessages((m) => [...m, { id: id + 1, from: "bria", error }]);
    } finally {
      busy.current = false;
      setThinking(false);
    }
  };

  const recorder = useRecorder((audio) => void ask({ audio }, ""), "O escribe tu pregunta.");
  const { state, start, stop, cancel } = recorder;

  const quiet = useCallback(() => {
    hush();
    setSpeaking(false);
  }, []);
  const listen = () => {
    if (busy.current || microphoneInUse()) return;
    quiet();
    allowSpeech();
    void start();
  };
  const wake = () => {
    if (!allowed || opened.current || microphoneInUse()) return;
    opened.current = true;
    setOpen(true);
    listen();
  };
  const hear = (audio: Blob) => {
    if (!allowed || busy.current) return;
    opened.current = true;
    setOpen(true);
    allowSpeech();
    void ask({ audio }, "");
  };
  const close = () => {
    opened.current = false;
    cancel();
    quiet();
    setOpen(false);
  };
  const toggle = () => (state === "recording" ? stop() : listen());

  useEffect(() => hush, []);

  // The listener is installed once; it reads the latest of these.
  const now = useRef({ allowed, wake, hear, toggle, stop, state });
  useEffect(() => {
    now.current = { allowed, wake, hear, toggle, stop, state };
  });
  useEffect(() => {
    let clicked = false; // the focus was left there by the mouse or a finger
    let pressedAt = 0; // 0 while Space is not ours
    const pointer = () => {
      clicked = true;
    };
    const down = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key.startsWith("Arrow")) clicked = false;
      if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (pressedAt) return e.preventDefault(); // still held: neither repeats nor scrolls
      if (e.defaultPrevented || e.repeat) return;
      const at = e.target instanceof Element ? e.target : null;
      const orb = at?.closest("[data-bria-talk]");
      if (!orb && at?.closest(clicked && !opened.current ? USES_SPACE_AFTER_CLICK : USES_SPACE)) return;
      if (!opened.current && document.querySelector("dialog[open]")) return;
      const owner = opened.current ? null : spaceOwner();
      if (!owner && !now.current.allowed) return;
      e.preventDefault();
      e.stopPropagation();
      pressedAt = performance.now();
      if (owner) owner.press();
      else if (opened.current) now.current.toggle();
      else now.current.wake();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key !== " " || !pressedAt) return;
      e.preventDefault(); // or the focused button would be pressed as well
      const held = performance.now() - pressedAt;
      pressedAt = 0;
      if (held <= HOLD_MS) return;
      if (!opened.current) spaceOwner()?.release();
      else if (now.current.state === "recording") now.current.stop();
    };
    const lost = () => {
      pressedAt = 0;
    };
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", down, true);
    document.addEventListener("keyup", up, true);
    window.addEventListener("blur", lost);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", down, true);
      document.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", lost);
    };
  }, []);

  const wakeStable = useMemo(() => (allowed ? { wake: () => now.current.wake(), hear: (audio: Blob) => now.current.hear(audio) } : null), [allowed]);

  return (
    <WakeContext.Provider value={wakeStable}>
      {children}
      {allowed && (
        <AssistantDialog
          open={open}
          messages={messages}
          state={state}
          stream={recorder.stream}
          problem={recorder.error}
          thinking={thinking}
          speaking={speaking}
          sound={sound}
          onSound={(on) => {
            setSound(on);
            if (!on) quiet();
          }}
          onTalk={toggle}
          onSilence={stop}
          onAsk={(question, said) => {
            quiet();
            if (state !== "idle") cancel();
            void ask(question, said);
          }}
          onClose={close}
        />
      )}
    </WakeContext.Provider>
  );
}
