"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PasswordField } from "@/features/auth/PasswordField";
import { emissionApi } from "@/services/api/emission";
import type { Activation } from "@/types/emission";

interface CredentialsFormProps {
  companyId: string;
  disabled: boolean;
  onSaved: (state: Activation) => void;
  onCancel?: () => void;
}

/** Everything goes straight to the server, which ciphers it. Nothing is kept in this device. */
export function CredentialsForm({ companyId, disabled, onSaved, onCancel }: CredentialsFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [certificatePassword, setCertificatePassword] = useState("");
  const [user, setUser] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = file && user.trim() && userPassword && password;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complete) return setError("Completa todos los datos.");
    const form = new FormData();
    form.append("certificate", file);
    form.append("certificate_password", certificatePassword);
    form.append("sol_user", user.trim());
    form.append("sol_password", userPassword);
    form.append("password", password);
    setSaving(true);
    setError(null);
    try {
      onSaved(await emissionApi.saveCredentials(companyId, form));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <fieldset disabled={disabled || saving} className="flex min-w-0 flex-col gap-4 disabled:opacity-60">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-text-secondary">
          Certificado (.p12 o .pfx)
          <input
            type="file"
            accept=".p12,.pfx,application/x-pkcs12"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="min-w-0 rounded-xl border border-border bg-surface p-2.5 text-[14px] font-normal text-text-primary file:mr-3 file:rounded-lg file:border-0 file:bg-surface-muted file:px-3 file:py-2 file:text-[14px] file:font-semibold"
          />
        </label>
        <PasswordField label="Clave del certificado" value={certificatePassword} onChange={setCertificatePassword} autoComplete="new-password" />
        <TextField label="Usuario secundario de SUNAT" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={user} onChange={(e) => setUser(e.target.value)} />
        <PasswordField label="Clave del usuario secundario" value={userPassword} onChange={setUserPassword} autoComplete="new-password" />
        <PasswordField label="Tu contraseña de bria" value={password} onChange={setPassword} autoComplete="current-password" hint="Para confirmar que eres tú." />
        <p className="text-[14px] text-text-secondary">Se guarda cifrado y no se vuelve a mostrar. Cargarlo no enciende la emisión real.</p>
        {error && (
          <p role="alert" className="text-[14px] text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" loading={saving} className="h-14 text-[16px]">
          Guardar
        </Button>
        {onCancel && (
          <Button variant="ghost" size="lg" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </fieldset>
    </form>
  );
}
