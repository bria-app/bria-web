"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { TextField } from "@/components/ui/TextField";
import { PasswordField } from "@/features/auth/PasswordField";
import { emissionApi } from "@/services/api/emission";
import type { Activation } from "@/types/emission";

interface NumberingFormProps {
  companyId: string;
  state: Activation;
  onChange: (state: Activation) => void;
}

/** Which number comes next, and the way out when SUNAT already had one: say where SUNAT got to. */
export function NumberingForm({ companyId, state, onChange }: NumberingFormProps) {
  const [open, setOpen] = useState(!!state.clash);
  const [series, setSeries] = useState(state.clash.split("-")[0] || state.numbering[0]?.series || "");
  const [last, setLast] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!last || !password) return setError("Escribe el último número y tu contraseña.");
    setBusy(true);
    setError(null);
    try {
      onChange(await emissionApi.confirmNumber(companyId, series, Number(last), password));
      setLast("");
      setPassword("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {state.clash && (
        <p role="alert" className="rounded-2xl bg-warning-soft p-4 text-[15px]">
          SUNAT ya tenía el número <strong>{state.clash}</strong>. bria dejó de emitir para no repetir números. Busca en SUNAT el último comprobante de esa serie y escríbelo aquí.
        </p>
      )}
      <p className="text-[15px] text-text-secondary">bria pone estos números y nunca retroceden. Los del portal de SUNAT son otra serie y no se mezclan.</p>
      <dl className="flex flex-col gap-2 text-[15px]">
        {state.numbering.map((s) => (
          <div key={s.series} className="flex justify-between gap-4">
            <dt className="min-w-0">{s.name}</dt>
            <dd className="shrink-0 text-text-secondary">
              sigue <span className="font-mono text-text-primary">{s.series}-{s.next}</span>
            </dd>
          </div>
        ))}
      </dl>
      {open ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="flex flex-col gap-4"
        >
          <Select aria-label="Serie" value={series} onChange={setSeries} options={state.numbering.map((s) => ({ value: s.series, label: `${s.series} · ${s.name}` }))} />
          <TextField label="Último número en SUNAT" hint="Solo el número. bria seguirá con el siguiente." inputMode="numeric" autoComplete="off" value={last} onChange={(e) => setLast(e.target.value.replace(/\D/g, "").slice(0, 7))} className="[&_input]:font-mono" />
          <PasswordField label="Tu contraseña de bria" value={password} onChange={setPassword} autoComplete="current-password" />
          {error && (
            <p role="alert" className="text-[14px] text-danger">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" variant="strong" loading={busy}>
            Guardar numeración
          </Button>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="min-h-11 self-start text-[14px] font-semibold text-accent-text">
          Ya usé estas series antes
        </button>
      )}
    </>
  );
}
