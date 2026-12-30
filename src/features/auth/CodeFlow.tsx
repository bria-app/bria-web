"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { checkPasswordCode, loginWithCode, requestCode, resetPassword } from "@/services/auth";
import { ApiError } from "@/services/api/client";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthHeading } from "./AuthHeading";
import { CODE_LENGTH, CodeInput } from "./CodeInput";
import { FlyingLetter } from "./FlyingLetter";
import { PasswordField } from "./PasswordField";
import { PasswordStrength } from "./PasswordStrength";
import { CODE_MINUTES, savePendingCode, type CodePurpose, type PendingCode } from "./pendingCode";
import { useBusyStage } from "./stage";
import { emailError, newPasswordError } from "./validation";

const RESEND_MS = 60_000;

interface CodeFlowProps {
  purpose: CodePurpose;
  /** What was typed in the sign-in form. */
  email: string;
  /** A code already on its way when the page was reloaded. */
  pending: PendingCode | null;
  onSignedIn: () => void;
  onBack: () => void;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Algo falló. Inténtalo de nuevo.");

/** Email, six numbers, and a new password when that is what they came for. Ends signed in. */
export function CodeFlow({ purpose, email: typed, pending, onSignedIn, onBack }: CodeFlowProps) {
  const [email, setEmail] = useState(pending?.email ?? (typed.includes("@") ? typed : ""));
  const [step, setStep] = useState<"email" | "code" | "password">(pending ? "code" : "email");
  const [sentAt, setSentAt] = useState(pending?.sentAt ?? 0);
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useBusyStage(busy);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(messageOf(err));
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (emailError(email)) return;
    const to = email.trim().toLowerCase();
    await run(async () => {
      await requestCode(to, purpose);
      const now = Date.now();
      savePendingCode({ email: to, purpose, sentAt: now });
      setEmail(to);
      setSentAt(now);
      setCode("");
      setTouched(false);
      setStep("code");
    }).catch(() => {});
  };

  const check = async (full: string) => {
    await run(async () => {
      if (purpose === "login") {
        await loginWithCode(email, full);
        savePendingCode(null);
        onSignedIn();
        return;
      }
      setPass(await checkPasswordCode(email, full));
      savePendingCode(null);
      setStep("password");
    }).catch((err: unknown) => {
      // Offline, the six numbers stay: they are still good.
      if (err instanceof ApiError && err.status > 0 && err.status < 500) setCode("");
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (newPasswordError(password)) return;
    await run(async () => {
      await resetPassword(pass, password);
      onSignedIn();
    }).catch(() => {});
  };

  const back = (
    <button
      type="button"
      onClick={() => {
        savePendingCode(null);
        onBack();
      }}
      className="inline-flex min-h-11 items-center gap-2 self-center px-3 text-sm font-semibold text-text-secondary hover:text-text-primary"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" /> Entrar con mi contraseña
    </button>
  );

  if (step === "password") {
    return (
      <form key="password" onSubmit={save} noValidate className="auth-step flex flex-col gap-5">
        <AuthHeading title="Elige tu nueva contraseña" error={error}>
          Al guardarla entras directo y se cierran tus otras sesiones.
        </AuthHeading>
        {/* So the password manager knows which account it is updating. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <PasswordField
          label="Contraseña nueva"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          autoFocus
          error={touched ? newPasswordError(password) : null}
          hint="Mínimo 8 caracteres, con letras y números."
        />
        <PasswordStrength password={password} />
        <Button type="submit" size="lg" loading={busy} className="w-full">
          Guardar y entrar
        </Button>
        {back}
      </form>
    );
  }

  if (step === "code") {
    return (
      <div key="code" className="auth-step flex flex-col gap-5">
        <FlyingLetter key={`letter-${sentAt}`} />
        <AuthHeading title="Mira tu correo" error={error}>
          Si <strong className="break-all text-text-primary">{email}</strong> tiene cuenta, ahí te llega un código de {CODE_LENGTH} números. Revisa
          también Spam.
        </AuthHeading>
        <CodeInput
          value={code}
          invalid={Boolean(error) && !code}
          disabled={busy}
          onChange={(next) => {
            setCode(next);
            if (next.length === CODE_LENGTH && next !== code) void check(next);
          }}
        />
        <p role="status" className="sr-only">
          {busy ? "Revisando el código" : ""}
        </p>
        <Resend key={`resend-${sentAt}`} from={sentAt} disabled={busy} onResend={() => void send()} />
        {code.length === CODE_LENGTH && error && (
          <Button size="lg" loading={busy} onClick={() => void check(code)} className="w-full">
            Reintentar
          </Button>
        )}
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => {
              savePendingCode(null);
              setError(null);
              setStep("email");
            }}
            className="min-h-11 self-center px-3 text-sm font-semibold text-accent-text hover:underline"
          >
            Cambiar el correo
          </button>
          {back}
        </div>
      </div>
    );
  }

  return (
    <form key="email" onSubmit={(e) => void send(e)} noValidate className="auth-step flex flex-col gap-5">
      <AuthHeading title={purpose === "login" ? "Entra sin contraseña" : "Recupera tu cuenta"} error={error}>
        {purpose === "login" ? "Te enviamos un código al correo y listo." : "Te enviamos un código y eliges una contraseña nueva."}
      </AuthHeading>
      <TextField
        label="Tu correo"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoFocus
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={touched ? emailError(email) : null}
        hint="¿Entras con un usuario? Pide tu contraseña a quien administra la tienda."
        placeholder="tu@correo.pe"
        prefix={<Mail aria-hidden className="h-[18px] w-[18px]" />}
      />
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Enviarme el código
      </Button>
      <div className="flex flex-col">
        <button
          type="button"
          onClick={() => {
            setTouched(true);
            if (emailError(email)) return;
            setError(null);
            setStep("code");
          }}
          className="min-h-11 self-center px-3 text-sm font-semibold text-accent-text hover:underline"
        >
          Ya tengo un código
        </button>
        {back}
      </div>
    </form>
  );
}

/** Counts down to the next code the API will accept to send. */
function Resend({ from, disabled, onResend }: { from: number; disabled: boolean; onResend: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const left = Math.ceil((from + RESEND_MS - now) / 1000);
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(id);
  }, [left, now]);
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-[14px] text-text-secondary">
      <span>Vence en {CODE_MINUTES} minutos.</span>
      {left > 0 ? (
        <span className="tabular-nums">Otro código en {left} s</span>
      ) : (
        <button type="button" disabled={disabled} onClick={onResend} className="min-h-11 font-semibold text-accent-text hover:underline disabled:opacity-50">
          Enviar otro código
        </button>
      )}
    </div>
  );
}
