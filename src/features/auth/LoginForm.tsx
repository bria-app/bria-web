"use client";

import { useEffect, useState } from "react";
import { Mail, Sparkles } from "lucide-react";
import { emailCodesAvailable, login } from "@/services/auth";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthHeading } from "./AuthHeading";
import { PasswordField } from "./PasswordField";
import type { CodePurpose } from "./pendingCode";
import { useBusyStage } from "./stage";

interface LoginFormProps {
  /** Called once the tokens are stored; the page decides where to go next. */
  onSignedIn: () => void;
  onCreateAccount: () => void;
  onCode: (purpose: CodePurpose, typed: string) => void;
}

export function LoginForm({ onSignedIn, onCreateAccount, onCode }: LoginFormProps) {
  // Owners sign in with their email; sellers have no email and use the username their owner gave them.
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [codes, setCodes] = useState(false);
  useBusyStage(loading);
  useEffect(() => {
    let here = true;
    void emailCodesAvailable().then((available) => here && setCodes(available));
    return () => {
      here = false;
    };
  }, []);

  const identifierProblem = touched && !identifier.trim() ? "Escribe tu correo o tu usuario." : null;
  const passwordProblem = touched && !password ? "Escribe tu contraseña." : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!identifier.trim() || !password) return;
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos iniciar sesión. Inténtalo de nuevo.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="auth-step flex flex-col gap-5">
      <AuthHeading title="Hola de nuevo" error={error}>
        Entra con tu correo o tu usuario.
      </AuthHeading>

      <div className="flex flex-col gap-4">
        <TextField
          label="Correo o usuario"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={identifierProblem}
          hint="Si eres vendedor, usa el usuario que te dieron."
          placeholder="tu@correo.pe"
          prefix={<Mail aria-hidden className="h-[18px] w-[18px]" />}
        />
        <PasswordField label="Contraseña" value={password} onChange={setPassword} autoComplete="current-password" error={passwordProblem} />
        <button
          type="button"
          onClick={() => (codes ? onCode("password", identifier.trim()) : setShowRecovery((v) => !v))}
          aria-expanded={codes ? undefined : showRecovery}
          className="-my-2 min-h-11 self-start text-[14px] font-semibold text-accent-text hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </button>
        {showRecovery && !codes && (
          <div className="rounded-xl bg-surface-soft px-4 py-3 text-[13px] leading-relaxed text-text-secondary">
            Si trabajas en una tienda, pídele a quien administra la cuenta que te asigne una contraseña nueva desde{" "}
            <strong className="text-text-primary">Configuración → Equipo y permisos</strong>. La recuperación por correo todavía no está
            disponible.
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Entrar
        </Button>
        {codes && (
          <Button variant="secondary" size="lg" disabled={loading} onClick={() => onCode("login", identifier.trim())} className="w-full">
            <Sparkles aria-hidden className="h-4 w-4 text-accent-text" /> Entrar con un código al correo
          </Button>
        )}
      </div>

      <p className="text-center text-sm text-text-secondary">
        ¿Tu negocio aún no usa bria?{" "}
        <button type="button" onClick={onCreateAccount} className="min-h-11 font-semibold text-accent-text hover:underline">
          Crea una cuenta
        </button>
      </p>
    </form>
  );
}
