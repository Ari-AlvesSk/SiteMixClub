import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Lock, ShieldCheck, QrCode, Mail, Loader2, AlertTriangle, Check, CreditCard } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { SiPix, SiMercadopago } from "react-icons/si";
import { Logo } from "@/components/brand/Logo";
import { GoldParticles } from "@/components/fx/Effects";
import { TicketVisual } from "@/components/TicketVisual";
import { useShop } from "@/components/sections/Pricing";
import {
  api,
  ApiError,
  ageFromIso,
  brDateToIso,
  brl,
  fmtEventDate,
  isValidCpf,
  maskCpfInput,
  maskDateInput,
  maskPhoneInput,
  whatsappLink,
} from "@/lib/api";

type Fields = "name" | "cpf" | "birthDate" | "email" | "email2" | "phone" | "acceptTerms";

export default function Ingressos() {
  const search = useSearch();
  const preselect = new URLSearchParams(search).get("tipo");
  const { data, loading, error } = useShop();

  const [ticketId, setTicketId] = useState<string | null>(preselect);
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [birth, setBirth] = useState("");
  const [email, setEmail] = useState("");
  const [email2, setEmail2] = useState("");
  const [phone, setPhone] = useState("");
  const [accept, setAccept] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Fields, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<Partial<Record<Fields, string>>>({});
  const [trap, setTrap] = useState(""); // campo-isca: só robôs preenchem
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const buyable = useMemo(() => (data?.tickets ?? []).filter((t) => t.onlineSale), [data]);
  useEffect(() => {
    if (!buyable.length) return;
    if (!ticketId || !buyable.some((t) => t.id === ticketId && !t.soldOut)) {
      const first = buyable.find((t) => !t.soldOut);
      if (first) setTicketId(first.id);
    }
  }, [buyable, ticketId]);
  const ticket = buyable.find((t) => t.id === ticketId) ?? null;

  const birthIso = brDateToIso(birth);
  const errors: Partial<Record<Fields, string>> = {
    name: name.trim().split(/\s+/).filter(Boolean).length < 2 ? "Informe nome e sobrenome, como no documento" : undefined,
    cpf: !isValidCpf(cpf) ? "CPF inválido" : undefined,
    birthDate: !birthIso
      ? "Use o formato dd/mm/aaaa"
      : ageFromIso(birthIso) < 18
        ? "Entrada permitida somente para maiores de 18 anos"
        : ageFromIso(birthIso) > 110
          ? "Data inválida"
          : undefined,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? "E-mail inválido" : undefined,
    email2: email2.trim().toLowerCase() !== email.trim().toLowerCase() ? "Os e-mails não conferem" : undefined,
    phone: phone && phone.replace(/\D/g, "").length < 10 ? "Telefone incompleto" : undefined,
    acceptTerms: !accept ? "Aceite os termos para continuar" : undefined,
  };
  const err = (f: Fields) => (touched[f] ? serverErrors[f] || errors[f] : serverErrors[f]);
  const valid = !!ticket && Object.values(errors).every((e) => !e);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, cpf: true, birthDate: true, email: true, email2: true, phone: true, acceptTerms: true });
    setFormError("");
    if (!valid || !ticket) return;
    setSubmitting(true);
    try {
      const res = await api<{ orderId: string; accessKey: string; initPoint: string }>("/checkout", {
        body: { ticketId: ticket.id, name: name.trim(), cpf, birthDate: birthIso, email: email.trim(), phone, acceptTerms: true, website: trap },
      });
      // Guarda o pedido para a pessoa conseguir voltar à página do ingresso
      try {
        const saved = JSON.parse(localStorage.getItem("mix_orders") || "[]");
        saved.unshift({ id: res.orderId, key: res.accessKey, at: Date.now() });
        localStorage.setItem("mix_orders", JSON.stringify(saved.slice(0, 10)));
      } catch {
        /* ignore */
      }
      window.location.href = res.initPoint;
    } catch (e2) {
      const ex = e2 as ApiError;
      setServerErrors((ex.data?.fields as any) ?? {});
      setFormError(ex.message || "Não foi possível iniciar o pagamento.");
      setSubmitting(false);
    }
  }

  const eventName = data?.event.name ?? "Mix Club";
  const eventDate = fmtEventDate(data?.event.date);

  return (
    <div className="min-h-screen bg-[#0b0b0b] relative overflow-x-clip">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(203,165,78,0.1),transparent_40%),radial-gradient(circle_at_90%_80%,rgba(90,15,28,0.3),transparent_45%)]" />
      <GoldParticles density={0.00005} className="opacity-60" />

      <header className="relative z-10 container mx-auto px-4 md:px-6 py-5 flex items-center justify-between">
        <Link href="/" aria-label="Voltar ao site">
          <Logo size={38} />
        </Link>
        <Link href="/" className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-foreground/50 hover:text-primary transition-colors">
          <ArrowLeft size={14} /> Voltar ao site
        </Link>
      </header>

      <main className="relative z-10 container mx-auto px-4 md:px-6 pb-24 pt-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 md:mb-14">
          <p className="text-primary uppercase tracking-[0.45em] text-[11px] font-semibold mb-3">Ingresso online</p>
          <h1 className="font-display text-5xl md:text-7xl text-gold-gradient pb-2">{eventName}</h1>
          {eventDate && <p className="text-foreground/60 mt-2">{eventDate}{data?.event.location ? ` · ${data.event.location}` : ""}</p>}
        </motion.div>

        {loading && (
          <div className="flex items-center gap-3 text-foreground/50 py-20">
            <Loader2 className="animate-spin text-primary" /> Carregando ingressos…
          </div>
        )}

        {(error || (data && !data.salesOpen)) && (
          <div className="max-w-xl border border-primary/30 bg-[#0f0f0f] p-8">
            <AlertTriangle className="text-primary mb-4" />
            <h2 className="font-display text-3xl mb-3">Vendas online indisponíveis</h2>
            <p className="text-foreground/60 text-sm mb-6">
              No momento os ingressos estão sendo vendidos pelo WhatsApp. Chame a gente que respondemos rapidinho.
            </p>
            <a
              href={whatsappLink("Olá! Quero comprar ingresso para a Mix Club.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#1f7a46] hover:bg-[#23904f] text-white uppercase tracking-[0.25em] text-xs font-bold px-6 py-4"
            >
              <FaWhatsapp size={16} /> Comprar pelo WhatsApp
            </a>
          </div>
        )}

        {data?.salesOpen && (
          <div className="grid lg:grid-cols-[1.25fr_1fr] gap-10 xl:gap-16 items-start">
            <form onSubmit={submit} noValidate className="space-y-10">
              <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <input type="text" name="mix_ref_confirm" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
              </div>
              {data.sandbox && (
                <div className="border border-amber-500/40 bg-amber-500/10 text-amber-200 text-xs px-4 py-3">
                  Modo de teste do Mercado Pago ativo: nenhum valor real será cobrado.
                </div>
              )}

              {/* 1. Ingresso */}
              <section>
                <StepTitle n={1} title="Escolha seu ingresso" />
                <div className="grid sm:grid-cols-2 gap-3" role="radiogroup">
                  {buyable.map((t) => {
                    const sel = t.id === ticketId;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        role="radio"
                        aria-checked={sel}
                        disabled={t.soldOut}
                        onClick={() => setTicketId(t.id)}
                        className={`relative text-left p-5 border transition-all ${
                          sel ? "border-primary bg-primary/[0.08] shadow-[0_0_30px_rgba(203,165,78,0.12)]" : "border-white/10 hover:border-white/30 bg-[#0d0d0d]"
                        } ${t.soldOut ? "opacity-40 cursor-not-allowed" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-2xl text-foreground">{t.name}</p>
                            <p className="text-foreground/45 text-xs mt-1">{t.description}</p>
                          </div>
                          <span className={`w-5 h-5 shrink-0 border flex items-center justify-center ${sel ? "border-primary bg-primary" : "border-white/30"}`}>
                            {sel && <Check size={13} className="text-black" />}
                          </span>
                        </div>
                        <p className="mt-4 font-semibold text-primary text-lg">{brl(t.price)}</p>
                        {t.soldOut && <p className="text-destructive text-[10px] uppercase tracking-widest mt-1">Esgotado</p>}
                        {!t.soldOut && t.remaining !== null && t.remaining <= 20 && (
                          <p className="text-primary/80 text-[10px] uppercase tracking-widest mt-1">Últimos {t.remaining}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Dados */}
              <section>
                <StepTitle n={2} title="Seus dados" subtitle="Precisam ser iguais aos do documento com foto que você vai apresentar na entrada." />
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    className="sm:col-span-2"
                    label="Nome completo"
                    value={name}
                    onChange={setName}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    error={err("name")}
                    autoComplete="name"
                    placeholder="Como está no documento"
                  />
                  <Input
                    label="CPF"
                    value={cpf}
                    onChange={(v) => setCpf(maskCpfInput(v))}
                    onBlur={() => setTouched((t) => ({ ...t, cpf: true }))}
                    error={err("cpf")}
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                  />
                  <Input
                    label="Data de nascimento"
                    value={birth}
                    onChange={(v) => setBirth(maskDateInput(v))}
                    onBlur={() => setTouched((t) => ({ ...t, birthDate: true }))}
                    error={err("birthDate")}
                    inputMode="numeric"
                    placeholder="dd/mm/aaaa"
                    autoComplete="bday"
                  />
                  <Input
                    label="E-mail (o ingresso chega aqui)"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    error={err("email")}
                    autoComplete="email"
                    placeholder="voce@email.com"
                  />
                  <Input
                    label="Confirme o e-mail"
                    type="email"
                    value={email2}
                    onChange={setEmail2}
                    onBlur={() => setTouched((t) => ({ ...t, email2: true }))}
                    error={err("email2")}
                    autoComplete="off"
                    onPaste={(e) => e.preventDefault()}
                    placeholder="Digite novamente"
                  />
                  <Input
                    className="sm:col-span-2"
                    label="WhatsApp (opcional)"
                    value={phone}
                    onChange={(v) => setPhone(maskPhoneInput(v))}
                    onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                    error={err("phone")}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(62) 90000-0000"
                  />
                </div>
              </section>

              {/* 3. Pagamento */}
              <section>
                <StepTitle n={3} title="Pagamento" />
                <div className="border border-white/10 bg-[#0d0d0d] p-6">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-foreground/60">{ticket ? `1× ${ticket.name}` : "Selecione um ingresso"}</span>
                    <span>{ticket ? brl(ticket.price) : "—"}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-4">
                    <span className="uppercase tracking-[0.3em] text-xs text-foreground/50">Total</span>
                    <span className="font-display text-4xl text-gold-gradient pb-1">{ticket ? brl(ticket.price) : "—"}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 mt-5 text-foreground/50 text-xs">
                    <span className="inline-flex items-center gap-1.5"><SiPix className="text-[#32BCAD]" size={15} /> Pix</span>
                    <span className="inline-flex items-center gap-1.5"><CreditCard size={15} className="text-primary" /> Cartão de crédito</span>
                    <span className="inline-flex items-center gap-1.5"><SiMercadopago className="text-[#00B1EA]" size={18} /> Mercado Pago</span>
                  </div>
                </div>

                <label className="flex items-start gap-3 mt-5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={accept}
                    onChange={(e) => {
                      setAccept(e.target.checked);
                      setTouched((t) => ({ ...t, acceptTerms: true }));
                    }}
                    className="mt-1 w-4 h-4 accent-[#CBA54E]"
                  />
                  <span className="text-xs text-foreground/55 leading-relaxed">
                    Declaro ter 18 anos ou mais e que os dados acima são verdadeiros. Entendo que o ingresso é pessoal, vale para uma única
                    entrada e que será exigido documento com foto. Meus dados serão usados apenas para emitir e validar o ingresso.
                  </span>
                </label>
                {err("acceptTerms") && <p className="text-destructive text-xs mt-2">{err("acceptTerms")}</p>}

                {formError && (
                  <div className="mt-5 border border-destructive/50 bg-destructive/10 text-sm text-red-200 px-4 py-3 flex gap-2">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" /> {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group relative overflow-hidden w-full mt-6 bg-gold-gradient text-black font-bold uppercase tracking-[0.3em] text-sm py-5 shadow-[0_0_40px_rgba(203,165,78,0.25)] disabled:opacity-70 inline-flex items-center justify-center gap-3"
                >
                  <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                  {submitting ? <Loader2 className="animate-spin relative" size={18} /> : <Lock size={16} className="relative" />}
                  <span className="relative">{submitting ? "Abrindo pagamento…" : `Pagar ${ticket ? brl(ticket.price) : ""}`}</span>
                </button>
                <p className="text-center text-[11px] text-foreground/35 mt-3 inline-flex w-full justify-center items-center gap-1.5">
                  <ShieldCheck size={12} /> Pagamento processado com segurança pelo Mercado Pago
                </p>
              </section>
            </form>

            <aside className="lg:sticky lg:top-8 space-y-6">
              <p className="text-[10px] uppercase tracking-[0.4em] text-foreground/40">Prévia do seu ingresso</p>
              <AnimatePresence mode="wait">
                <motion.div key={ticket?.id ?? "none"} initial={{ opacity: 0, rotateY: -20 }} animate={{ opacity: 1, rotateY: 0 }} exit={{ opacity: 0 }}>
                  <TicketVisual
                    eventName={eventName}
                    eventDate={eventDate}
                    ticketName={ticket?.name}
                    price={ticket ? brl(ticket.price) : undefined}
                    name={name.trim()}
                    cpf={cpf.length === 14 ? cpf : undefined}
                    birth={birth.length === 10 ? birth : undefined}
                  />
                </motion.div>
              </AnimatePresence>
              <ul className="space-y-3 text-sm text-foreground/60">
                <li className="flex gap-3"><Mail size={16} className="text-primary shrink-0 mt-0.5" /> Assim que o pagamento for aprovado, o ingresso com QR Code chega no seu e-mail.</li>
                <li className="flex gap-3"><QrCode size={16} className="text-primary shrink-0 mt-0.5" /> Na entrada, mostre o QR Code e um documento com foto. Cada QR vale uma única entrada.</li>
                <li className="flex gap-3"><ShieldCheck size={16} className="text-primary shrink-0 mt-0.5" /> Pix costuma ser aprovado em segundos.</li>
              </ul>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

function StepTitle({ n, title, subtitle }: { n: number; title: string; subtitle?: string }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-4">
        <span className="w-9 h-9 border border-primary/60 text-primary font-display text-xl flex items-center justify-center">{n}</span>
        <h2 className="font-display text-3xl text-foreground">{title}</h2>
      </div>
      {subtitle && <p className="text-foreground/45 text-xs mt-2 ml-[3.25rem]">{subtitle}</p>}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  error,
  className = "",
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <div className={className}>
      <label className="mix-label">{label}</label>
      <input {...rest} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className="mix-input" />
      {error && <p className="text-destructive text-xs mt-1.5">{error}</p>}
    </div>
  );
}
