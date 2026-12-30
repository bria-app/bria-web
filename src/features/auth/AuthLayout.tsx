"use client";

import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { Breeze } from "@/features/assistant/Breeze";
import { BriaOrb } from "@/features/assistant/BriaOrb";
import { LOGIN_SCENES, pickLoginScene, rememberLoginScene } from "./scenes/loginScenes";
import { StageContext } from "./stage";

/** bria.'s public page (its own repo, bria-landing): the logo here leads back to it. */
const LANDING_URL = process.env.NEXT_PUBLIC_LANDING_URL ?? "/login";

/**
 * The sign-in stage: always ink, with bria's breeze along the lower edge. bria is awake above the
 * form: each key stirs the breeze, its eyes follow what you write and it closes them for a password.
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  const [index] = useState(pickLoginScene);
  useEffect(() => rememberLoginScene(index), [index]);
  const scene = LOGIN_SCENES[index];

  const stage = useRef<HTMLDivElement>(null);
  const shore = useRef<HTMLDivElement>(null);
  const calm = useRef(0);
  const [busy, setBusy] = useState(false);
  const [shy, setShy] = useState(false);
  useEffect(() => () => window.clearTimeout(calm.current), []);

  const attend = (target: EventTarget) => {
    if (!(target instanceof HTMLInputElement)) return;
    setShy(target.type === "password");
    stage.current?.style.setProperty("--look", String(Math.min(1, target.value.length / 14) - 0.5));
  };
  const stir = (target: EventTarget) => {
    attend(target);
    stage.current?.style.setProperty("--level", "0.75");
    window.clearTimeout(calm.current);
    calm.current = window.setTimeout(() => stage.current?.style.setProperty("--level", "0"), 150);
  };

  return (
    <StageContext.Provider value={setBusy}>
      <div
        ref={stage}
        data-mode="dark"
        onFocusCapture={(e) => attend(e.target)}
        onBlurCapture={() => setShy(false)}
        onInput={(e) => stir(e.target)}
        className="auth-stage ink-scope relative min-h-dvh overflow-x-clip bg-strong text-text-primary"
      >
        <div aria-hidden className="pointer-events-none fixed inset-0">
          <Breeze mood={busy ? "thinking" : "listening"} leaving={false} voice={stage} at={shore} />
          <div ref={shore} className="absolute inset-x-0 bottom-[14%] h-px" />
        </div>

        <div className="relative mx-auto grid min-h-dvh w-full max-w-[1280px] grid-rows-[auto_1fr] px-4 sm:px-10">
          <header className="flex items-center justify-between py-5 sm:py-7">
            <a href={LANDING_URL} aria-label="bria., página de inicio" className="rounded-lg">
              <Wordmark tone="onStrong" className="text-[28px] lg:text-[34px]" />
            </a>
            <p className="hidden text-[13px] text-text-muted sm:block">Hecho en Lima para las MYPE del Perú.</p>
          </header>

          <main className="grid items-center gap-14 pb-[max(24px,env(safe-area-inset-bottom))] lg:grid-cols-[1.1fr_440px] lg:pb-14">
            <section key={scene.id} className="hidden min-w-0 flex-col gap-10 lg:flex">
              <div className="scene-in flex flex-col gap-4">
                <h1 className="font-display text-[64px] font-bold leading-[0.96] tracking-[-0.045em]">{scene.title}</h1>
                <p className="max-w-md text-[18px] font-medium leading-relaxed text-text-secondary">{scene.text}</p>
              </div>
              <div className="scene-in [animation-delay:120ms]">
                <scene.Visual />
              </div>
            </section>

            <div className="auth-card mx-auto w-full max-w-[440px] self-start lg:self-center">
              <span data-shy={shy || undefined} className="auth-orb">
                <BriaOrb mood={busy ? "thinking" : "awake"} />
              </span>
              {children}
            </div>
          </main>
        </div>
      </div>
    </StageContext.Provider>
  );
}
