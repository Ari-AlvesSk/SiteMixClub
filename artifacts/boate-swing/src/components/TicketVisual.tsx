import type { ReactNode } from "react";
import { QrCode } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { TiltCard } from "@/components/fx/Effects";

/** Ingresso visual (usado na prévia da compra e na página do ingresso). */
export function TicketVisual({
  eventName,
  eventDate,
  ticketName,
  price,
  name,
  cpf,
  birth,
  code,
  qr,
  footer,
  tilt = true,
}: {
  eventName: string;
  eventDate?: string;
  ticketName?: string;
  price?: string;
  name?: string;
  cpf?: string;
  birth?: string;
  code?: string;
  qr?: ReactNode;
  footer?: ReactNode;
  tilt?: boolean;
}) {
  const body = (
    <div className="relative bg-gradient-to-br from-[#1a1712] via-[#0f0f0f] to-[#14100a] border border-primary/50 shadow-[0_30px_80px_rgba(0,0,0,0.6),0_0_60px_rgba(203,165,78,0.12)] overflow-hidden">
      <div className="absolute -right-16 -top-16 opacity-[0.07]">
        <LogoMark size={260} />
      </div>
      <div className="relative p-7 pb-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <LogoMark size={38} />
            <span className="font-display text-3xl text-gold-gradient pb-1">Mix Club</span>
          </div>
          <span className="text-[9px] uppercase tracking-[0.35em] text-primary/80 border border-primary/40 px-2 py-1">18+</span>
        </div>
        <p className="text-[10px] uppercase tracking-[0.35em] text-foreground/40">Evento</p>
        <p className="font-display text-2xl text-foreground leading-tight">{eventName}</p>
        {eventDate && <p className="text-primary text-xs mt-1">{eventDate}</p>}
        <div className="grid grid-cols-2 gap-4 mt-6">
          <Field label="Ingresso" value={ticketName || "—"} />
          <Field label="Valor" value={price || "—"} />
        </div>
      </div>

      {/* picote */}
      <div className="relative h-0">
        <div className="absolute -left-3 -top-3 w-6 h-6 rounded-full bg-[#0b0b0b] border-r border-primary/50" />
        <div className="absolute -right-3 -top-3 w-6 h-6 rounded-full bg-[#0b0b0b] border-l border-primary/50" />
        <div className="mx-6 border-t border-dashed border-primary/30" />
      </div>

      <div className="relative p-7 pt-6 grid grid-cols-[1fr_auto] gap-5 items-center">
        <div className="space-y-3 min-w-0">
          <Field label="Nome" value={name || "Seu nome aqui"} muted={!name} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="CPF" value={cpf || "000.000.000-00"} muted={!cpf} />
            <Field label="Nascimento" value={birth || "dd/mm/aaaa"} muted={!birth} />
          </div>
          <Field label="Identificação" value={code || "MIX-······"} muted={!code} mono />
        </div>
        <div className="w-[118px] h-[118px] bg-white flex items-center justify-center p-1.5 shrink-0">
          {qr ?? (
            <div className="w-full h-full bg-[repeating-linear-gradient(45deg,#e8e8e8_0_6px,#f7f7f7_6px_12px)] flex flex-col items-center justify-center text-center">
              <QrCode className="text-black/40" size={34} />
              <span className="text-[8px] uppercase tracking-wider text-black/50 mt-1 px-1 leading-tight">Liberado após o pagamento</span>
            </div>
          )}
        </div>
      </div>
      {footer && <div className="relative border-t border-primary/20 px-7 py-4">{footer}</div>}
    </div>
  );
  return tilt ? <TiltCard max={8}>{body}</TiltCard> : body;
}

function Field({ label, value, muted, mono }: { label: string; value: string; muted?: boolean; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] uppercase tracking-[0.3em] text-foreground/35">{label}</p>
      <p className={`truncate text-sm font-semibold ${muted ? "text-foreground/25" : "text-foreground"} ${mono ? "font-mono tracking-wider" : ""}`}>
        {value}
      </p>
    </div>
  );
}
