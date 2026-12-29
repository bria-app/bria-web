"use client";

import { cn } from "@/lib/utils";
import { BriaOrb } from "./BriaOrb";
import { useWakeBria } from "./AssistantProvider";

/** bria, always at hand in the header. On a computer it also says which key wakes it. */
export function WakeButton({ className, onSpace = true }: { className?: string; /** False where Space does something else. */ onSpace?: boolean }) {
  const wake = useWakeBria();
  if (!wake) return null;
  return (
    <button
      type="button"
      onClick={wake}
      aria-label="Habla con bria"
      title={onSpace ? "Habla con bria (tecla Espacio)" : "Habla con bria"}
      aria-haspopup="dialog"
      className={cn("flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl text-[14px] font-semibold text-text-primary transition-colors hover:bg-surface-muted lg:px-3", className)}
    >
      <BriaOrb mood="awake" className="orb-small" />
      <span className="hidden lg:inline">Habla con bria</span>
      {onSpace && <kbd className="hidden rounded-md border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] font-medium text-text-muted lg:inline">Espacio</kbd>}
    </button>
  );
}
