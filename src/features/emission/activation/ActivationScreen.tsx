"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataState } from "@/components/ui/DataState";
import { useApi } from "@/hooks/useApi";
import { useCompanyId } from "@/hooks/useCompanyId";
import { useRole } from "@/hooks/useRole";
import { dateTime } from "@/lib/format";
import { emissionApi } from "@/services/api/emission";
import type { Activation } from "@/types/emission";
import { BackupForm } from "./BackupForm";
import { CredentialsForm } from "./CredentialsForm";
import { LegalNameForm } from "./LegalNameForm";
import { LiveSwitch } from "./LiveSwitch";
import { PinForm } from "./PinForm";
import { NumberingForm } from "./NumberingForm";

const CARD = "flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5";
const H2 = "font-display text-[20px] font-bold tracking-[-0.02em]";
const WARN_DAYS = 30;

/** From test mode to real issuing: get the papers in SUNAT, load them, switch it on. */
export function ActivationScreen() {
  const companyId = useCompanyId();
  const { role } = useRole();
  const loaded = useApi(() => (companyId && role === "owner" ? emissionApi.activation(companyId) : Promise.resolve(null)), [companyId, role]);
  const [saved, setSaved] = useState<Activation | null>(null);
  const [replacing, setReplacing] = useState(false);
  const state = saved ?? loaded.data;
  const [now] = useState(() => Date.now());
  const left = state?.certificate_expires_at ? Math.floor((new Date(state.certificate_expires_at).getTime() - now) / 86_400_000) : 0;

  const stale = !!state && (!state.last_backup_at || now - new Date(state.last_backup_at).getTime() > 2 * 86_400_000);

  return (
    <div className="min-h-dvh bg-background text-text-primary">
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-5 pb-12 pt-5">
        <Link href="/emitir" className="flex min-h-11 items-center gap-1 text-[15px] font-semibold text-text-secondary">
          <ChevronLeft aria-hidden className="h-5 w-5" /> Volver a emitir
        </Link>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.03em]">Emisión real</h1>
          {state && <div>{state.live ? <Badge tone="success">Encendida</Badge> : <Badge tone="warning">Apagada: modo prueba</Badge>}</div>}
        </div>
        {role && role !== "owner" ? (
          <p role="alert" className="rounded-2xl bg-warning-soft p-4 text-[15px]">Solo el dueño de la cuenta puede ver esta página.</p>
        ) : (
          <DataState loading={loaded.loading && !state} error={state ? null : loaded.error} onRetry={loaded.reload}>
            {state && companyId && (
              <>
                {state.unavailable && (
                  <p role="alert" className="rounded-2xl bg-warning-soft p-4 text-[15px]">
                    {state.unavailable}
                  </p>
                )}
                {!state.configured && (
                  <section className={CARD}>
                    <h2 className={H2}>1. Consigue esto en SUNAT</h2>
                    <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] text-text-secondary">
                      <li>
                        El <strong className="text-text-primary">Certificado Digital Tributario</strong>: un archivo .p12 o .pfx con su clave.
                      </li>
                      <li>
                        Un <strong className="text-text-primary">usuario secundario</strong> con un solo permiso: enviar documentos electrónicos (SEE-Del contribuyente). Nunca uses aquí tu clave SOL principal.
                      </li>
                    </ul>
                  </section>
                )}
                {state.configured && !replacing ? (
                  <section className={CARD}>
                    <h2 className={H2}>Certificado</h2>
                    <dl className="flex flex-col gap-2 text-[15px]">
                      <div>
                        <dt className="text-[13px] text-text-muted">A nombre de</dt>
                        <dd className="break-words font-semibold">{state.certificate_name}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] text-text-muted">Vence</dt>
                        <dd className={left < WARN_DAYS ? "font-semibold text-danger" : ""}>
                          {new Date(state.certificate_expires_at ?? "").toLocaleDateString("es-PE", { dateStyle: "long" })}
                          {left < 0 ? " (vencido)" : left < WARN_DAYS ? ` (quedan ${left} días)` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[13px] text-text-muted">Usuario secundario</dt>
                        <dd className="font-mono">{state.sol_user_hint}</dd>
                      </div>
                    </dl>
                    <button type="button" onClick={() => setReplacing(true)} className="min-h-11 self-start text-[14px] font-semibold text-accent-text">
                      Cambiar certificado o usuario
                    </button>
                  </section>
                ) : (
                  <section className={CARD}>
                    <h2 className={H2}>{state.configured ? "Cambiar certificado o usuario" : "2. Cárgalo aquí"}</h2>
                    <CredentialsForm
                      companyId={companyId}
                      disabled={!!state.unavailable}
                      onSaved={(next) => {
                        setSaved(next);
                        setReplacing(false);
                      }}
                      onCancel={state.configured ? () => setReplacing(false) : undefined}
                    />
                  </section>
                )}
                <section className={CARD}>
                  <h2 className={H2}>Nombre en las boletas</h2>
                  <LegalNameForm companyId={companyId} state={state} onChange={setSaved} />
                </section>
                <section className={CARD}>
                  <h2 className={H2}>Clave de emisión</h2>
                  <PinForm companyId={companyId} state={state} onChange={setSaved} />
                </section>
                {state.configured && !replacing && (
                  <section className={CARD}>
                    <h2 className={H2}>{state.live ? "Apagar" : "Encender"}</h2>
                    <LiveSwitch key={String(state.live)} companyId={companyId} state={state} onChange={setSaved} />
                  </section>
                )}
                <section className={CARD}>
                  <h2 className={H2}>Numeración</h2>
                  <NumberingForm key={state.clash} companyId={companyId} state={state} onChange={setSaved} />
                </section>
                <section className={CARD}>
                  <h2 className={H2}>Copia de respaldo</h2>
                  <p className={stale ? "rounded-2xl bg-warning-soft p-4 text-[15px]" : "text-[15px] text-text-secondary"}>
                    {!state.last_backup_at
                      ? "La copia automática diaria todavía no está activa en el servidor."
                      : `${stale ? "La copia automática se detuvo. La última es" : "bria guarda una copia de todo cada día. La última:"} ${dateTime(state.last_backup_at)}.`}
                  </p>
                  <BackupForm companyId={companyId} />
                </section>
              </>
            )}
          </DataState>
        )}
      </main>
    </div>
  );
}
