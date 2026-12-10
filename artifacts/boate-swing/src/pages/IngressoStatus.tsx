import { useEffect, useRef, useState } from "react";
import { Link, useSearch } from "wouter";
import { motion } from "framer-motion";
import { Loader2, CheckCircle2, Clock, XCircle, Mail, Download, RefreshCw, ArrowLeft, AlertTriangle } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { Logo } from "@/components/brand/Logo";
import { TicketVisual } from "@/components/TicketVisual";
import { api, ApiError, brl, fmtBirth, fmtDateTime, fmtEventDate, whatsappLink } from "@/lib/api";

interface OrderStatus {
  id: string;
  code: string;
  status: "pending" | "paid" | "cancelled" | "refunded";
  statusLabel: string;
  paymentStatus: string | null;
  paymentStatusDetail: string | null;
  initPoint: string | null;
  ticketName: string;
  amount: number;
  eventName: string;
  eventDate: string | null;
  eventLocation: string | null;
  buyer: { name: string; cpf: string; birthDate: string; email: string };
  emailSent: boolean;
  emailConfigured: boolean;
  usedAt: string | null;
  qrDataUrl: string | null;
}

/** Chuva de confete dourado quando o pagamento é confirmado. */
function Confetti() {
  const pieces = Array.from({ length: 60 }, (_, i) => i);
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {pieces.map((i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.8;
        const dur = 2.4 + Math.random() * 2;
        const size = 6 + Math.random() * 8;
        return (
          <motion.span
            key={i}
            className="absolute top-0 block"
            style={{
              left: `${left}%`,
              width: size,
              height: size * 0.45,
              background: i % 3 === 0 ? "#F3DC9B" : i % 3 === 1 ? "#CBA54E" : "#8A6A26",
            }}
            initial={{ y: -40, rotate: 0, opacity: 1 }}
            animate={{ y: "105vh", rotate: 720 * (Math.random() > 0.5 ? 1 : -1), opacity: [1, 1, 0] }}
            transition={{ duration: dur, delay, ease: "easeIn" }}
          />
        );
      })}
    </div>
  );
}

export default function IngressoStatus() {
  const params = new URLSearchParams(useSearch());
  const id = params.get("pedido") ?? "";
  const key = params.get("chave") ?? "";

  const [order, setOrder] = useState<OrderStatus | null>(null);
  const [error, setError] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [resend, setResend] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [resendMsg, setResendMsg] = useState("");
  const prevStatus = useRef<string | null>(null);
  const polls = useRef(0);

  useEffect(() => {
    if (!id || !key) {
      setError("Link do ingresso incompleto.");
      return;
    }
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const o = await api<OrderStatus>(`/orders/${id}?key=${encodeURIComponent(key)}`);
        if (!alive) return;
        if (prevStatus.current === "pending" && o.status === "paid") setCelebrate(true);
        if (prevStatus.current === null && o.status === "paid" && sessionStorage.getItem(`mix_seen_${id}`) !== "1") {
          setCelebrate(true);
        }
        if (o.status === "paid") sessionStorage.setItem(`mix_seen_${id}`, "1");
        prevStatus.current = o.status;
        setOrder(o);
        polls.current += 1;
        if (o.status === "pending" && polls.current < 150) timer = setTimeout(load, polls.current < 20 ? 3000 : 8000);
      } catch (e) {
        if (!alive) return;
        setError((e as ApiError).status === 404 ? "Pedido não encontrado. Confira o link recebido." : "Não foi possível carregar o pedido.");
      }
    };
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id, key]);

  async function resendEmail() {
    setResend("sending");
    try {
      await api(`/orders/${id}/resend?key=${encodeURIComponent(key)}`, { method: "POST", body: {} });
      setResend("sent");
    } catch (e) {
      setResend("error");
      setResendMsg((e as ApiError).message);
    }
  }

  const paid = order?.status === "paid";

  return (
    <div className="min-h-screen bg-[#0b0b0b] relative overflow-x-clip">
      {celebrate && <Confetti />}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(203,165,78,0.12),transparent_55%)]" />
      <header className="relative z-10 container mx-auto px-4 md:px-6 py-5 flex items-center justify-between">
        <Link href="/"><Logo size={38} /></Link>
        <Link href="/" className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-foreground/50 hover:text-primary">
          <ArrowLeft size={14} /> Site
        </Link>
      </header>

      <main className="relative z-10 container mx-auto px-4 md:px-6 pb-20 pt-6 max-w-5xl">
        {error && (
          <div className="max-w-lg mx-auto text-center border border-white/10 p-10">
            <AlertTriangle className="mx-auto text-primary mb-4" />
            <p className="text-foreground/70 mb-6">{error}</p>
            <a href={whatsappLink("Olá! Preciso de ajuda com meu ingresso.")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary underline">
              <FaWhatsapp /> Falar com a equipe
            </a>
          </div>
        )}

        {!order && !error && (
          <div className="flex flex-col items-center gap-4 py-32 text-foreground/60">
            <Loader2 className="animate-spin text-primary" size={36} /> Consultando seu pedido…
          </div>
        )}

        {order && (
          <div className="grid lg:grid-cols-[1fr_1.05fr] gap-10 lg:gap-14 items-start">
            <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
              {paid ? (
                <>
                  <div className="flex items-center gap-3 text-emerald-400 mb-4">
                    <CheckCircle2 size={28} />
                    <span className="uppercase tracking-[0.3em] text-xs font-bold">Pagamento aprovado</span>
                  </div>
                  <h1 className="font-display text-5xl md:text-6xl text-gold-gradient pb-2 mb-4">Seu ingresso está garantido!</h1>
                  <p className="text-foreground/65 leading-relaxed mb-6">
                    {order.emailSent ? (
                      <>Enviamos o ingresso para <strong className="text-foreground">{order.buyer.email}</strong>. Confira também a caixa de spam ou promoções.</>
                    ) : (
                      <>Seu ingresso já está liberado abaixo. {order.emailConfigured ? "O e-mail está sendo enviado para " : "Guarde esta página ou baixe o QR Code. E-mail: "}<strong className="text-foreground">{order.buyer.email}</strong>.</>
                    )}
                  </p>
                  {order.usedAt && (
                    <div className="border border-amber-500/40 bg-amber-500/10 text-amber-200 text-sm px-4 py-3 mb-6">
                      Este ingresso já foi utilizado em {fmtDateTime(order.usedAt)}.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {order.qrDataUrl && (
                      <a
                        href={order.qrDataUrl}
                        download={`ingresso-${order.code}.png`}
                        className="inline-flex items-center gap-2 bg-gold-gradient text-black uppercase tracking-[0.25em] text-[11px] font-bold px-5 py-3.5"
                      >
                        <Download size={15} /> Baixar QR Code
                      </a>
                    )}
                    <button
                      onClick={resendEmail}
                      disabled={resend === "sending" || resend === "sent"}
                      className="inline-flex items-center gap-2 border border-primary/50 text-primary hover:bg-primary/10 uppercase tracking-[0.25em] text-[11px] font-bold px-5 py-3.5 disabled:opacity-60"
                    >
                      {resend === "sending" ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
                      {resend === "sent" ? "E-mail reenviado" : "Reenviar por e-mail"}
                    </button>
                  </div>
                  {resend === "error" && <p className="text-destructive text-xs mt-3">{resendMsg}</p>}

                  <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-4 text-sm border-t border-white/10 pt-6">
                    <dt className="text-foreground/40 text-[10px] uppercase tracking-[0.3em]">Identificação</dt>
                    <dd className="font-mono">{order.code}</dd>
                    <dt className="text-foreground/40 text-[10px] uppercase tracking-[0.3em]">Ingresso</dt>
                    <dd>{order.ticketName} · {brl(order.amount)}</dd>
                    <dt className="text-foreground/40 text-[10px] uppercase tracking-[0.3em]">Evento</dt>
                    <dd>{order.eventName}</dd>
                  </dl>
                </>
              ) : order.status === "pending" ? (
                <>
                  <div className="flex items-center gap-3 text-primary mb-4">
                    <Clock size={26} />
                    <span className="uppercase tracking-[0.3em] text-xs font-bold">Aguardando pagamento</span>
                  </div>
                  <h1 className="font-display text-5xl text-foreground mb-4">Quase lá…</h1>
                  <p className="text-foreground/60 leading-relaxed mb-6">
                    {order.paymentStatus === "rejected"
                      ? "O pagamento foi recusado. Você pode tentar de novo com outro cartão ou pagar com Pix."
                      : order.paymentStatus === "in_process" || order.paymentStatus === "pending"
                        ? "Seu pagamento está em análise. Esta página atualiza sozinha assim que for aprovado."
                        : "Assim que o pagamento for confirmado, o ingresso aparece aqui e é enviado para o seu e-mail. Esta página atualiza sozinha."}
                  </p>
                  <div className="flex items-center gap-3 text-foreground/45 text-xs mb-8">
                    <RefreshCw size={14} className="animate-spin [animation-duration:3s]" /> Verificando automaticamente…
                  </div>
                  {order.initPoint && (
                    <a href={order.initPoint} className="inline-flex items-center gap-2 bg-gold-gradient text-black uppercase tracking-[0.25em] text-[11px] font-bold px-6 py-4">
                      {order.paymentStatus === "rejected" ? "Tentar novamente" : "Continuar pagamento"}
                    </a>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 text-destructive mb-4">
                    <XCircle size={26} />
                    <span className="uppercase tracking-[0.3em] text-xs font-bold">{order.statusLabel}</span>
                  </div>
                  <h1 className="font-display text-5xl text-foreground mb-4">Pedido {order.status === "refunded" ? "estornado" : "cancelado"}</h1>
                  <p className="text-foreground/60 mb-6">Este ingresso não é válido para entrada. Em caso de dúvida, fale com a gente.</p>
                  <Link href="/ingressos" className="inline-flex items-center gap-2 border border-primary/50 text-primary px-6 py-4 uppercase tracking-[0.25em] text-[11px] font-bold">
                    Comprar novo ingresso
                  </Link>
                </>
              )}

              <a
                href={whatsappLink(`Olá! Tenho uma dúvida sobre o ingresso ${order.code}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-10 inline-flex items-center gap-2 text-foreground/45 hover:text-[#25D366] text-xs uppercase tracking-[0.25em]"
              >
                <FaWhatsapp size={15} /> Precisa de ajuda?
              </a>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <div className={paid ? "" : "opacity-60 grayscale-[30%]"}>
                <TicketVisual
                  eventName={order.eventName}
                  eventDate={fmtEventDate(order.eventDate)}
                  ticketName={order.ticketName}
                  price={brl(order.amount)}
                  name={order.buyer.name}
                  cpf={order.buyer.cpf}
                  birth={fmtBirth(order.buyer.birthDate)}
                  code={order.code}
                  qr={order.qrDataUrl ? <img src={order.qrDataUrl} alt="QR Code do ingresso" className="w-full h-full" /> : undefined}
                  footer={
                    <p className="text-[10px] uppercase tracking-[0.25em] text-foreground/40 text-center">
                      {paid ? "Apresente este QR Code + documento com foto na entrada" : "QR Code liberado após a confirmação do pagamento"}
                    </p>
                  }
                />
              </div>
              {paid && order.qrDataUrl && (
                <div className="mt-6 bg-white p-4 max-w-[300px] mx-auto lg:hidden">
                  <img src={order.qrDataUrl} alt="QR Code ampliado" className="w-full" />
                </div>
              )}
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
}
