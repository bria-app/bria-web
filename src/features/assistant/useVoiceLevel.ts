"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Quiet for this long after having talked: the question is over. Whoever has said a lot is telling a
 * sale, and stops to think between products. */
const SILENCE_MS = 1200;
const LONG_SILENCE_MS = 2300;
const LONG_MS = 2500;
/** Below this it is background noise, not a voice. */
const VOICE = 0.05;

/**
 * Follows how loud the voice is: moves `target` through the `--level` CSS variable (without
 * rendering React) and calls `onSilence` when she stops talking. In a loud shop the silence may
 * never come: tapping always works.
 */
export function useVoiceLevel(stream: MediaStream | null, target: RefObject<HTMLElement | null>, onSilence: () => void) {
  const silence = useRef(onSilence);
  useEffect(() => {
    silence.current = onSilence;
  });

  useEffect(() => {
    if (!stream || typeof AudioContext === "undefined") return;
    const element = target.current;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let frame = 0;
    let level = 0;
    let loudest = 0;
    let voiced = 0; // ms of voice heard
    let lastVoice = 0;
    let before = performance.now();
    const tick = (now: number) => {
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      level += (Math.min(1, rms * 6) - level) * 0.35;
      element?.style.setProperty("--level", level.toFixed(3));
      loudest = Math.max(loudest * 0.999, level);
      if (level > Math.max(VOICE, loudest * 0.3)) {
        voiced += now - before;
        lastVoice = now;
      }
      before = now;
      if (voiced > 300 && now - lastVoice > (voiced > LONG_MS ? LONG_SILENCE_MS : SILENCE_MS)) {
        voiced = 0;
        silence.current();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      element?.style.setProperty("--level", "0");
      void context.close();
    };
  }, [stream, target]);
}
