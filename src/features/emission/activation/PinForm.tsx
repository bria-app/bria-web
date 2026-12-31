"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/features/auth/PasswordField";
import { emissionApi } from "@/services/api/emission";
import type { Activation } from "@/types/emission";
import { PinField } from "../PinField";

interface PinFormProps {
  companyId: string;
  state: Activation;
  onChange: (state: Activation) => void;
}

/** The key asked for each real comprobante, so an unlocked phone is not enough to issue. */
export function PinForm({ companyId, state, onChange }: PinFormProps) {
  const [editing, setEditing] = useState(!state.has_pin);
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <>
        <p className="text-[15px] text-text-secondary">Creada. bria la pide cada vez que se emite o anula algo real.</p>
        <button type="button" onClick={() => setEditing(true)} className="min-h-11 self-start text-[14px] font-semibold text-accent-text">
          Cambiar la clave
        </button>
      </>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4 || !password) return setError("Completa la clave y tu contraseña.");
    if (pin !== again) return setError("Las dos claves no son iguales.");
    setSaving(true);
    setError(null);
    try {
      onChange(await emissionApi.savePin(companyId, pin, password));
      setEditing(false);
      setPin("");
      setAgain("");
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <p className="text-[15px] text-text-secondary">bria la pedirá para cada boleta o factura real. Dásela solo a quien pueda emitir.</p>
      <PinField label="Clave nueva" hint="De 4 a 6 números. No uses 1234 ni la de tu tarjeta." value={pin} onChange={setPin} />
      <PinField label="Escríbela otra vez" value={again} onChange={setAgain} />
      <PasswordField label="Tu contraseña de bria" value={password} onChange={setPassword} autoComplete="current-password" />
      {error && (
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" variant="secondary" loading={saving} className="h-14 text-[16px]">
        Guardar la clave
      </Button>
    </form>
  );
}
