"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const MAX_SECONDS = 60;
type RecorderState = "idle" | "starting" | "recording";

function explain(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError") return "bria no tiene permiso para usar el micrófono. Actívalo en los ajustes del navegador.";
  if (name === "NotFoundError") return "No encontramos un micrófono en este equipo.";
  return "No se pudo usar el micrófono. Inténtalo otra vez o escribe la venta.";
}

/**
 * Records one voice note: `start`, then `stop` (delivers it) or `cancel` (throws it away). It
 * stops by itself after a minute, and the microphone is released as soon as it ends.
 */
export function useRecorder(onAudio: (audio: Blob) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const keep = useRef(false);
  const mounted = useRef(true);
  const deliver = useRef(onAudio);
  useEffect(() => {
    deliver.current = onAudio;
  });

  const finish = useCallback((keepAudio: boolean) => {
    keep.current = keepAudio;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      finish(false);
    };
  }, [finish]);

  useEffect(() => {
    if (state !== "recording") return;
    const began = Date.now();
    const timer = window.setInterval(() => {
      const passed = Math.floor((Date.now() - began) / 1000);
      setSeconds(passed);
      if (passed >= MAX_SECONDS) finish(true);
    }, 250);
    return () => window.clearInterval(timer);
  }, [state, finish]);

  /** Whether it is recording: nothing is replaced when the microphone could not be opened. */
  const start = async (): Promise<boolean> => {
    setError(null);
    setSeconds(0);
    // Browsers only offer the microphone over HTTPS (or on this same computer).
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("El micrófono necesita que bria se abra con una dirección segura (https).");
      return false;
    }
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        // A shop is noisy: let the phone clean the voice before it is recorded.
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const release = () => stream.getTracks().forEach((t) => t.stop());
      if (!mounted.current) {
        release();
        return false;
      }
      const next = new MediaRecorder(stream, { audioBitsPerSecond: 64_000 });
      const chunks: Blob[] = [];
      next.ondataavailable = (e) => chunks.push(e.data);
      next.onstop = () => {
        release();
        recorder.current = null;
        if (!mounted.current) return;
        setState("idle");
        if (keep.current) deliver.current(new Blob(chunks, { type: next.mimeType }));
      };
      recorder.current = next;
      next.start();
      setState("recording");
      return true;
    } catch (err) {
      setState("idle");
      setError(explain(err));
      return false;
    }
  };

  return { state, seconds, error, start, stop: () => finish(true), cancel: () => finish(false) };
}
