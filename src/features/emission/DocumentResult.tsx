"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, Clock, Download, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useApi } from "@/hooks/useApi";
import { soles } from "@/lib/format";
import { emissionApi, sharedPdfUrl } from "@/services/api/emission";
import type { ElectronicDocument } from "@/types/emission";
import { isMobile } from "./draft";
import { CancelDocument } from "./CancelDocument";
import { PrintButton } from "./PrintButton";
import { docLabel } from "./labels";

const VIEW = {
  aceptado: { icon: CircleCheck, tone: "text-success", title: "Aceptada por SUNAT" },
  pendiente: { icon: Clock, tone: "text-warning", title: "Guardada, falta enviarla" },
  rechazado: { icon: CircleAlert, tone: "text-danger", title: "SUNAT la rechazó" },
} as const;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** A phone hands the PDF itself to WhatsApp through its share menu; a laptop cannot. */
const sharesFiles = (file: File) => window.matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [file] });

/** Straight to the customer's chat: the app on a phone, WhatsApp Web on a laptop. */
function chatUrl(phone: string, text: string) {
  const message = encodeURIComponent(text);
  if (phone && !window.matchMedia("(pointer: coarse)").matches) return `https://web.whatsapp.com/send?phone=51${phone}&text=${message}`;
  return `https://wa.me/${phone && `51${phone}`}?text=${message}`;
}

interface DocumentResultProps {
  companyId: string;
  document: ElectronicDocument;
  /** Customer's mobile, when it was given for this sale. */
  phone?: string;
  onUpdate: (document: ElectronicDocument) => void;
  /** Whether this person may undo it. */
  canCancel: boolean;
  startCancel?: boolean;
}

/** One issued comprobante: SUNAT's answer and its PDF. */
export function DocumentResult({ companyId, document: d, phone: given = "", onUpdate, canCancel, startCancel = false }: DocumentResultProps) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Loaded ahead: phones only open the share menu right after a tap, not after a download.
  const pdf = useApi(() => emissionApi.pdf(companyId, d.id), [companyId, d.id, d.status]);
  const [phone, setPhone] = useState(given);
  const [downloaded, setDownloaded] = useState(false);
  const { icon: Icon, tone, title } = VIEW[d.status];
  const label = docLabel(d);
  const which = `${label.toLowerCase()} electrónica ${d.number} por ${soles(d.total)}`;
  const text = d.corrects_number
    ? `Hola, te enviamos tu ${which}. Anula la ${d.document_type} ${d.corrects_number}.`
    : `Hola, ¡gracias por tu compra! Te enviamos tu comprobante electrónico: ${which}.`;
  const file = pdf.data && new File([pdf.data], `${label} ${d.number}.pdf`, { type: "application/pdf" });
  const link = sharedPdfUrl(d);
  const viaMenu = !!file && sharesFiles(file);
  const incomplete = !!phone && !isMobile(phone);

  const openChat = (message: string) => window.open(chatUrl(phone, message), "_blank", "noopener,noreferrer");

  const attachPdf = async () => {
    if (!file) return pdf.reload();
    setError(null);
    if (viaMenu) {
      try {
        await navigator.share({ files: [file], text });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return; // she closed the menu
        setError("No se pudo abrir el menú para compartir. Guarda el PDF y adjúntalo en WhatsApp.");
      }
      return;
    }
    download(file);
    setDownloaded(true);
    openChat(text);
  };

  const resend = async () => {
    setSending(true);
    setError(null);
    try {
      onUpdate(await emissionApi.resend(companyId, d.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar. Inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <Icon aria-hidden className={`h-16 w-16 ${tone}`} strokeWidth={1.5} />
      <div role="status" className="flex flex-col gap-1">
        <p className="font-display text-[24px] font-bold tracking-[-0.02em]">{title}</p>
        <p className="text-[15px] text-text-secondary">
          {label} <span className="font-mono">{d.number}</span>
        </p>
        <p className="font-mono text-[30px] font-semibold">{soles(d.total)}</p>
        <p className="break-words text-[15px] text-text-secondary">{d.client_name || "Cliente sin nombre"}</p>
      </div>
      {d.status !== "aceptado" && <p className="w-full break-words rounded-xl bg-surface-muted px-4 py-3 text-[14px] text-text-secondary">{d.sunat_message}</p>}
      {d.corrects_number && <p className="text-[15px] text-text-secondary">Anula la {d.document_type} {d.corrects_number}</p>}
      {d.cancelled_by && (
        <p className="w-full rounded-xl bg-danger-soft px-4 py-3 text-[14px] font-semibold text-danger">Anulada con la nota de crédito {d.cancelled_by}</p>
      )}
      {d.environment === "beta" && <p className="text-[13px] text-text-muted">Es una prueba: no tiene valor y no aparece en SUNAT.</p>}
      <div className="flex w-full flex-col gap-2">
        {canCancel && d.can_cancel && startCancel && <CancelDocument companyId={companyId} document={d} onCancelled={onUpdate} startOpen />}
        {d.status === "pendiente" && (
          <Button size="lg" loading={sending} onClick={resend} className="h-14 text-[16px]">
            Enviar a SUNAT otra vez
          </Button>
        )}
        {d.status === "aceptado" && (
          <>
            <TextField
              label="Celular del cliente"
              hint={viaMenu && !link ? "Si no sale en tus chats, toca primero «Abrir chat nuevo»." : "Opcional: sin número, eliges el chat en WhatsApp"}
              error={incomplete ? "Debe tener 9 dígitos y empezar con 9." : null}
              inputMode="tel"
              autoComplete="off"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
              className="text-left [&_input]:font-mono"
            />
            <Button size="lg" loading={!link && pdf.loading} disabled={incomplete} onClick={() => (link ? openChat(`${text}\n${link}`) : void attachPdf())} className="h-14 text-[16px]">
              <MessageCircle aria-hidden className="h-5 w-5" /> {pdf.error && !link ? "Volver a cargar el PDF" : "Enviar por WhatsApp"}
            </Button>
            {downloaded && (
              <p role="status" className="rounded-xl bg-surface-muted px-4 py-3 text-[14px] text-text-secondary">
                El PDF ya está en tus descargas. Arrástralo al chat que se abrió y envíalo.
              </p>
            )}
            {viaMenu && !link && isMobile(phone) && (
              <a href={chatUrl(phone, text)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary h-14 px-6 text-[16px]">
                Abrir chat nuevo
              </a>
            )}
          </>
        )}
        {d.status !== "rechazado" && <PrintButton companyId={companyId} documentId={d.id} onError={setError} />}
        {d.status !== "rechazado" && file && (
          <Button variant="ghost" size="lg" onClick={() => download(file)}>
            <Download aria-hidden className="h-5 w-5" /> Guardar el PDF
          </Button>
        )}
        {canCancel && d.can_cancel && !startCancel && <CancelDocument companyId={companyId} document={d} onCancelled={onUpdate} />}
        {(error || pdf.error) && (
          <p role="alert" className="text-[14px] text-danger">
            {error ?? pdf.error}
          </p>
        )}
      </div>
    </div>
  );
}
