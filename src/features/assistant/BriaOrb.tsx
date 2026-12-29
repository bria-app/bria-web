import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type OrbMood = "awake" | "listening" | "thinking" | "speaking";

/**
 * bria's final dot, awake: it grows, opens its eyes and moves with the voice (`--level`, 0 to 1,
 * set by `useVoiceLevel`). Drawn with CSS only; styles in globals.css.
 */
export const BriaOrb = forwardRef<HTMLSpanElement, { mood: OrbMood; className?: string }>(function BriaOrb({ mood, className }, ref) {
  return (
    <span ref={ref} aria-hidden data-mood={mood} className={cn("orb", className)}>
      <span className="orb-ring" />
      <span className="orb-ring orb-ring-2" />
      <span className="orb-body">
        <span className="orb-eyes">
          <span className="orb-eye" />
          <span className="orb-eye" />
        </span>
      </span>
    </span>
  );
});
