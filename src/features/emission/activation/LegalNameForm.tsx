"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PasswordField } from "@/features/auth/PasswordField";
import { emissionApi } from "@/services/api/emission";
import type { Activation } from "@/types/emission";

interface LegalNameFormProps {
  companyId: string;
  state: Activation;
  onChange: (state: Activation) => void;
}

/** The issuer's name on every comprobante. The shop's name goes above it, as customers know it. */
export function LegalNameForm({ companyId, state, onChange }: LegalNameFormProps) {
  const [editing, setEditing] = useState(!state.legal_name);
  const [name, setName] = useState(state.legal_name);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <>
        <div className="text-[15px]">
          <p className="break-words font-semibold">{state.legal_name}</p>
          <p className="text-text-secondary">
            RUC <span className="font-mono">{state.ruc}</span>
            {state.shop_name !== state.legal_name && ` · Nombre comercial: ${state.shop_name}`}
          </p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="min-h-11 self-start text-[14px] font-semibold text-accent-text">
          Cambiar el nombre
        </button>
      </>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password) return setError("Completa el nombre y tu contraseña.");
    setSaving(true);
    setError(null);
    try {
      onChange(await emissionApi.saveLegalName(companyId, name.trim(), password));
      setEditing(false);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <TextField
        label="Nombre o razón social en SUNAT"
        hint={state.ruc.startsWith("10") ? "Los apellidos y nombres completos del RUC, tal como salen al entrar a SUNAT." : "Tal como sale en la ficha RUC."}
        autoComplete="off"
        maxLength={250}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <PasswordField label="Tu contraseña de bria" value={password} onChange={setPassword} autoComplete="current-password" />
      <p className="text-[14px] text-text-secondary">«{state.shop_name}» seguirá saliendo como nombre comercial.</p>
      {error && (
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" variant="secondary" loading={saving} className="h-14 text-[16px]">
        Guardar el nombre
      </Button>
    </form>
  );
}
