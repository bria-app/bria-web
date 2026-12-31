"use client";

import { TextField } from "@/components/ui/TextField";

interface PinFieldProps {
  label: string;
  value: string;
  onChange: (pin: string) => void;
  hint?: string;
  autoFocus?: boolean;
}

/** The short key of real issuing. Not a password field: browsers would offer to save it for whoever holds the phone. */
export function PinField({ label, value, onChange, hint, autoFocus }: PinFieldProps) {
  return (
    <TextField
      label={label}
      hint={hint}
      inputMode="numeric"
      autoComplete="off"
      autoFocus={autoFocus}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className="[&_input]:font-mono [&_input]:text-[20px] [&_input]:tracking-[0.35em] [&_input]:[-webkit-text-security:disc]"
    />
  );
}
