"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export const CODE_LENGTH = 6;

interface CodeInputProps {
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
}

/** Six cells drawn over one real input, so pasting, the phone's suggestion and screen readers all work. */
export function CodeInput({ value, onChange, invalid, disabled }: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <input
        aria-label={`Código de ${CODE_LENGTH} números`}
        aria-invalid={invalid || undefined}
        autoComplete="one-time-code"
        inputMode="numeric"
        autoFocus
        readOnly={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSelect={(e) => {
          // The cells show no cursor: keep it at the end, unless everything is selected.
          const el = e.currentTarget;
          if (el.selectionStart === el.selectionEnd && el.selectionEnd !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
        }}
        // Invisible but on top; 16px keeps the iPhone from zooming in.
        className="absolute inset-0 z-10 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0 outline-none"
      />
      <div aria-hidden className={cn("flex items-center gap-1.5 sm:gap-2", invalid && "auth-shake")}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            style={{ ["--i" as string]: i }}
            data-on={value[i] ? "" : undefined}
            data-next={focused && !disabled && i === Math.min(value.length, CODE_LENGTH - 1) ? "" : undefined}
            data-invalid={invalid || undefined}
            data-checking={disabled || undefined}
            className={cn("code-cell", i === 3 && "ml-2 sm:ml-3")}
          >
            {value[i] && <span className="code-digit">{value[i]}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
