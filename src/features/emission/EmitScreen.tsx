"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataState } from "@/components/ui/DataState";
import { Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { Wordmark } from "@/components/brand/Wordmark";
import { useApi } from "@/hooks/useApi";
import { useCompanyId } from "@/hooks/useCompanyId";
import { useStartScreen } from "@/hooks/useDevicePref";
import { useSpaceKey } from "@/hooks/useSpaceKey";
import { useUnsaved } from "@/hooks/useUnsaved";
import { useRole } from "@/hooks/useRole";
import { soles } from "@/lib/format";
import { cn } from "@/lib/utils";
import { emissionApi } from "@/services/api/emission";
import type { Dictation, ElectronicDocument, IssueBody } from "@/types/emission";
import { EMPTY_CLIENT } from "@/features/pos/client";
import { PaymentChoice } from "@/features/pos/PaymentChoice";
import { WakeButton } from "@/features/assistant/WakeButton";
import { learnFrom } from "@/features/vocabulary/learn";
import { ClientFields } from "./ClientFields";
import { DictateButton } from "./DictateButton";
import { DocumentResult } from "./DocumentResult";
import { DocumentTypePicker } from "./DocumentTypePicker";
import { onSale } from "./dictatedSale";
import { HeardPanel } from "./HeardPanel";
import { LinesEditor } from "./LinesEditor";
import { PriceQuestions } from "./PriceQuestions";
import { RecentDocuments } from "./RecentDocuments";
import { ReviewModal } from "./ReviewModal";
import { answerPrices, currentSale, dictatedDraft, draftProblem, draftTotal, emptyDraft, frequentItems, newRequestId, toBody, type Draft } from "./draft";

const H2 = "font-display text-[20px] font-bold tracking-[-0.02em]";

/**
 * Say or write the sale, settle what is doubtful, issue. One column on a phone, with the total at the
 * thumb; on a laptop the sale takes the wide side and customer, total and history stay beside it.
 */
export function EmitScreen() {
  const companyId = useCompanyId();
  const { role, isAdmin } = useRole();
  const setup = useApi(() => (companyId ? emissionApi.setup(companyId) : Promise.resolve(null)), [companyId]);
  const recent = useApi(() => (companyId ? emissionApi.list(companyId) : Promise.resolve([])), [companyId]);
  const documents = useMemo(() => recent.data ?? [], [recent.data]);
  const frequent = useMemo(() => frequentItems(documents), [documents]);
  const [start, setStart] = useStartScreen();

  const [draft, setDraft] = useState<Draft>(emptyDraft);
  // Belongs to this draft: a retry after a lost connection must not issue it twice.
  const [requestId, setRequestId] = useState(newRequestId);
  const [review, setReview] = useState<IssueBody | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [issued, setIssued] = useState<ElectronicDocument | null>(null);
  const [issuedPhone, setIssuedPhone] = useState("");
  const [opened, setOpened] = useState<ElectronicDocument | null>(null);

  // With one just issued on screen, Space goes straight to dictating the next.
  const [dictateNext, setDictateNext] = useState(false);
  const next = (dictate: boolean) => {
    setDictateNext(dictate);
    setIssued(null);
  };
  useSpaceKey({ press: () => next(true), release: () => undefined }, !!issued && !!setup.data?.dictation);

  // A sale told to bria needs the form in front.
  useEffect(() => onSale(() => next(false)), []);

  const [heard, setHeard] = useState<Dictation | null>(null);
  const toast = useToast();

  const total = draftTotal(draft);
  useUnsaved(currentSale(draft) !== null);
  const problem = draftProblem(draft);

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setRequestId(newRequestId());
  };

  // The sale a new recording replaced, to bring it back if that recording comes to nothing.
  const replaced = useRef<{ draft: Draft; heard: Dictation | null } | null>(null);
  const startOver = () => {
    replaced.current = { draft, heard };
    change(emptyDraft(draft.doc));
    setHeard(null);
    setTried(false);
  };
  const keep = () => {
    if (!replaced.current) return;
    change(replaced.current.draft);
    setHeard(replaced.current.heard);
    replaced.current = null;
  };

  const fillFrom = (dictation: Dictation) => {
    const over = replaced.current;
    const previous = over ?? { draft, heard };
    replaced.current = null;
    change(dictatedDraft(dictation, documents));
    setHeard(dictation);
    setTried(true); // show what is missing right away, before she looks for it
    toast(over ? "Venta nueva. Se borró la anterior." : "Listo, revisa los datos.", {
      undo: () => {
        change(previous.draft);
        setHeard(previous.heard);
      },
    });
  };

  const issue = async (pin: string) => {
    if (!companyId || !review || sending) return;
    setSending(true);
    setError(null);
    try {
      setIssued(await emissionApi.issue(companyId, review, pin));
      setIssuedPhone(draft.phone);
      void learnFrom(companyId, draft.lines.map((l) => ({ heard: l.heard, final: l.description }))).then((told) => told && toast(told));
      setReview(null);
      setDraft(emptyDraft(draft.doc));
      setRequestId(newRequestId());
      setTried(false);
      setHeard(null);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo emitir. Inténtalo de nuevo.");
    } finally {
      setSending(false);
      recent.reload();
    }
  };

  const real = setup.data?.environment === "produccion";
  const waiting = documents.filter((d) => d.status === "pendiente" && d.environment === "produccion").length;
  const blocked = setup.data?.problem ?? (isAdmin ? null : "Tu usuario no puede emitir comprobantes. Pídeselo al dueño de la cuenta.");
  const questions = draft.lines.filter((l) => l.choice);

  const openReview = () => {
    setTried(true);
    setError(null);
    if (!problem && setup.data) setReview(toBody(draft, requestId, setup.data.environment));
  };
  const totalAndReview = (
    <>
      {tried && problem && (
        <p role="alert" className="text-[14px] font-semibold text-danger">
          {problem}
        </p>
      )}
      <div className="flex items-center gap-4 lg:flex-col lg:items-stretch">
        <p className="min-w-0 flex-1 leading-tight lg:flex lg:items-baseline lg:justify-between">
          <span className="block text-[13px] text-text-muted lg:text-[15px]">Total con IGV</span>
          <span className="block truncate font-mono text-[22px] font-semibold lg:text-[28px]">{soles(total)}</span>
        </p>
        <Button size="lg" className="h-14 px-8 text-[16px]" onClick={openReview}>
          Revisar
        </Button>
      </div>
    </>
  );
  const history =
    recent.error && !recent.data ? (
      <p role="alert" className="text-[14px] text-danger">
        No pudimos cargar tus últimos comprobantes. {recent.error}
      </p>
    ) : (
      <RecentDocuments documents={documents} onOpen={setOpened} />
    );

  return (
    <div className="min-h-dvh bg-background text-text-primary">
      <header className="mx-auto flex max-w-xl items-center gap-3 px-5 pt-5 lg:max-w-7xl lg:px-8">
        <Wordmark className="text-[24px]" />
        {setup.data && (real ? <Badge tone="success">Emisión real</Badge> : <Badge tone="warning">Modo prueba</Badge>)}
        <Link href="/dashboard" className="ml-auto flex min-h-11 items-center text-[14px] font-semibold text-text-secondary">
          Ver todo<span className="hidden sm:inline">&nbsp;bria</span>
        </Link>
        <WakeButton onSpace={!!blocked || !setup.data?.dictation} />
      </header>

      <main className={cn("mx-auto flex max-w-xl flex-col gap-8 px-5 pt-5 lg:max-w-7xl lg:px-8 lg:pb-10", issued ? "pb-10" : "pb-44")}>
        {waiting > 0 && (
          <p role="status" className="rounded-2xl bg-warning-soft p-4 text-[15px]">
            {waiting === 1 ? "Un comprobante real todavía no llega" : `${waiting} comprobantes reales todavía no llegan`} a SUNAT. bria lo intenta cada 10 minutos; las facturas deben llegar antes de 3 días.
          </p>
        )}
        <DataState loading={setup.loading && !setup.data} error={setup.error} onRetry={setup.reload}>
          {issued && companyId ? (
            <div className="mx-auto flex w-full max-w-xl flex-col gap-2 pt-4">
              <DocumentResult companyId={companyId} document={issued} phone={issuedPhone} canCancel={isAdmin} onUpdate={(d) => { setIssued(d); recent.reload(); }} />
              <Button variant="secondary" size="lg" className="h-14 text-[16px]" onClick={() => next(false)}>
                Emitir otra
              </Button>
              <div className="pt-6">{history}</div>
            </div>
          ) : blocked ? (
            <>
              <p role="alert" className="rounded-2xl bg-warning-soft p-4 text-[15px] text-text-primary">
                {blocked}
              </p>
              {history}
            </>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
              <div className="flex min-w-0 flex-col gap-6">
                <h1 className="sr-only">Emitir boleta o factura</h1>
                {companyId && setup.data?.dictation ? (
                  <DictateButton companyId={companyId} current={currentSale(draft)} onStartOver={startOver} onKeep={keep} onDictated={fillFrom} autoStart={dictateNext} />
                ) : (
                  <p className="text-[14px] text-text-muted">El dictado por voz todavía no está activado.</p>
                )}
                {heard && <HeardPanel heard={heard} />}
                <PriceQuestions lines={questions} onAnswer={(keys, reading) => change({ lines: answerPrices(draft.lines, keys, reading) })} />
                <DocumentTypePicker value={draft.doc} onChange={(doc) => change({ doc, client: EMPTY_CLIENT })} />
                <section className="flex flex-col gap-3">
                  <h2 className={H2}>¿Qué vendiste?</h2>
                  <LinesEditor companyId={companyId} lines={draft.lines} frequent={frequent} onChange={(lines) => change({ lines })} />
                </section>
              </div>

              <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-6">
                <section className="flex flex-col gap-3">
                  <h2 className={H2}>¿Para quién?</h2>
                  <ClientFields
                    lookupCompanyId={setup.data?.client_lookup ? companyId : null}
                    doc={draft.doc}
                    client={draft.client}
                    total={total}
                    documents={documents}
                    onChange={(client) => change({ client })}
                    phone={draft.phone}
                    onPhone={(phone) => change({ phone })}
                  />
                </section>
                <section className="flex flex-col gap-3">
                  <h2 className={H2}>
                    ¿Cómo te pagó? <span className="font-sans text-[13px] font-normal tracking-normal text-text-muted">Opcional</span>
                  </h2>
                  <PaymentChoice label="Forma de pago" value={draft.payment} onChange={(payment) => change({ payment })} />
                </section>
                <div className="hidden flex-col gap-3 rounded-2xl border border-border bg-surface p-5 lg:flex">{totalAndReview}</div>
                {history}
              </div>
            </div>
          )}

          {role === "owner" && (
            <Link href="/emitir/activar" className="flex min-h-11 items-center text-[14px] font-semibold text-accent-text">
              {real ? "Certificado y emisión real" : "Activar emisión real"}
            </Link>
          )}
          <div className="flex items-center justify-between gap-4 text-[14px] text-text-secondary lg:justify-start">
            <span>Abrir bria siempre en esta pantalla</span>
            <Switch label="Abrir bria siempre en esta pantalla" checked={start === "emitir"} onChange={(on) => setStart(on ? "emitir" : "inicio")} />
          </div>
        </DataState>
      </main>

      {!issued && !blocked && setup.data && (
        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="mx-auto flex max-w-xl flex-col gap-2 px-5 py-3">{totalAndReview}</div>
        </div>
      )}

      <ReviewModal body={review} total={total} phone={draft.phone} sending={sending} error={error} onIssue={issue} onClose={() => setReview(null)} />
      <Modal open={!!opened} onClose={() => setOpened(null)} title="Comprobante" size="sm">
        {opened && companyId && (
          <DocumentResult companyId={companyId} document={opened} canCancel={isAdmin} onUpdate={(d) => { setOpened(d); recent.reload(); }} />
        )}
      </Modal>
    </div>
  );
}
