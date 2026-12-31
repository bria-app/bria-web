"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PasswordField } from "@/features/auth/PasswordField";
import { emissionApi } from "@/services/api/emission";
import type { Activation } from "@/types/emission";

interface LiveSwitchProps {
  companyId: string;
  state: Activation;
  onChange: (state: Activation) => void;
}

/** Turning it on asks for the RUC and the password: from then on every comprobante is real. */
export function LiveSwitch({ companyId, state, onChange }: LiveSwitchProps) {
  const [ruc, setRuc] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"live" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const missing = !state.legal_name ? "el nombre que figura en SUNAT" : !state.has_pin ? "la clave de emisión" : null;

  const run = async (what: "live" | "delete", action: () => Promise<Activation>) => {
    if (!password) return setError("Escribe tu contraseña de bria.");
    setBusy(what);
    setError(null);
    try {
      onChange(await action());
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar. Inténtalo de nuevo.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void run("live", () => emissionApi.setLive(companyId, !state.live, password, ruc));
      }}
      className="flex flex-col gap-4"
    >
      <p className="text-[15px] text-text-secondary">
        {state.live
          ? "Vuelve al modo prueba. Lo ya emitido sigue siendo válido."
          : "Desde ese momento cada boleta y factura es real, cuenta para tus impuestos y queda en SUNAT."}
      </p>
      {!state.live && missing && <p className="rounded-2xl bg-warning-soft p-4 text-[15px]">Antes guarda arriba {missing}.</p>}
      {!state.live && (
        <TextField
          label="Escribe el RUC de tu tienda"
          hint={`Para confirmar: ${state.ruc}`}
          inputMode="numeric"
          autoComplete="off"
          value={ruc}
          onChange={(e) => setRuc(e.target.value.replace(/\D/g, "").slice(0, 11))}
          className="[&_input]:font-mono"
        />
      )}
      <PasswordField label="Tu contraseña de bria" value={password} onChange={setPassword} autoComplete="current-password" />
      {error && (
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        variant={state.live ? "strong" : "primary"}
        loading={busy === "live"}
        disabled={!!busy || (!state.live && (!!state.unavailable || !!missing || ruc !== state.ruc))}
        className="h-14 text-[16px]"
      >
        {state.live ? "Volver al modo prueba" : "Encender emisión real"}
      </Button>
      {!state.live && (
        <Button variant="ghost" size="lg" loading={busy === "delete"} disabled={!!busy} onClick={() => void run("delete", () => emissionApi.deleteCredentials(companyId, password))}>
          Borrar certificado y usuario de bria
        </Button>
      )}
    </form>
  );
}
