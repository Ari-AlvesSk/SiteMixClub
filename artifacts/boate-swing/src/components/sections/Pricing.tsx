import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Check, QrCode, Mail, ShieldCheck, Ticket } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { SectionTitle, TiltCard } from "@/components/fx/Effects";
import { api, brl, whatsappLink } from "@/lib/api";

export interface ShopTicket {
  id: string;
  name: string;
  price: number;
  description: string;
  onlineSale: boolean;
  soldOut: boolean;
  remaining: number | null;
}
export interface ShopData {
  salesOpen: boolean;
  sandbox: boolean;
  event: { name: string; date: string | null; location: string };
  tickets: ShopTicket[];
}

export function useShop() {
  const [data, setData] = useState<ShopData | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    api<ShopData>("/shop")
      .then((d) => alive && setData(d))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);
  return { data, error, loading: !data && !error };
}

export default function Pricing() {
  const { data, loading } = useShop();
  const tickets = data?.tickets ?? [];
  const highlight = Math.floor(tickets.length / 2);

  return (
    <section id="ingressos" className="relative py-24 md:py-36 bg-[#0d0d0d] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(203,165,78,0.08),transparent_60%)]" />
      <div className="relative container mx-auto px-4 md:px-6">
        <SectionTitle kicker="Garanta sua noite" title="Ingressos">
          {data?.salesOpen
            ? "Compre online com Pix ou cartão e receba o ingresso com QR Code na hora, no seu e-mail."
            : "Escolha seu ingresso e fale com a gente pelo WhatsApp."}
        </SectionTitle>

        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[440px] border border-white/10 bg-white/[0.02] animate-pulse" />
            ))}
          </div>
        )}

        {!loading && tickets.length > 0 && (
          <div
            className={`grid gap-6 mx-auto ${
              tickets.length === 1 ? "max-w-sm" : tickets.length === 2 ? "sm:grid-cols-2 max-w-3xl" : "sm:grid-cols-2 lg:grid-cols-3 max-w-6xl"
            }`}
          >
            {tickets.map((t, i) => {
              const hl = i === highlight && tickets.length > 1;
              const canBuy = data?.salesOpen && t.onlineSale && !t.soldOut;
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className={hl ? "lg:-translate-y-4" : ""}
                >
                  <TiltCard
                    className={`h-full flex flex-col p-8 md:p-10 border ${
                      hl
                        ? "border-primary bg-gradient-to-b from-primary/[0.12] to-[#0b0b0b] shadow-[0_0_60px_rgba(203,165,78,0.18)]"
                        : "border-white/10 bg-[#0b0b0b] hover:border-primary/50"
                    } transition-colors`}
                    max={7}
                  >
                    <div data-testid={`card-pricing-${t.name.toLowerCase()}`} className="flex flex-col h-full">
                      {hl && (
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold-gradient text-black text-[10px] uppercase tracking-[0.3em] px-4 py-1.5 font-bold">
                          Mais escolhido
                        </span>
                      )}
                      <div className="flex items-start justify-between mb-6">
                        <Ticket className={hl ? "text-primary" : "text-primary/60"} size={26} />
                        {t.soldOut && <span className="text-[10px] uppercase tracking-widest text-destructive border border-destructive/50 px-2 py-1">Esgotado</span>}
                        {!t.soldOut && t.remaining !== null && t.remaining <= 20 && (
                          <span className="text-[10px] uppercase tracking-widest text-primary border border-primary/40 px-2 py-1">Últimos {t.remaining}</span>
                        )}
                      </div>
                      <h3 className="font-display text-4xl text-foreground mb-2">{t.name}</h3>
                      <p className="text-foreground/50 text-sm mb-8 min-h-[2.5rem]">{t.description}</p>
                      <div className="flex items-baseline gap-1 mb-8">
                        <span className="text-primary text-lg">R$</span>
                        <span className="font-display text-6xl text-gold-gradient leading-none pb-1">
                          {t.price.toFixed(2).split(".")[0]}
                        </span>
                        <span className="text-foreground/50 text-lg">,{t.price.toFixed(2).split(".")[1]}</span>
                      </div>
                      <ul className="space-y-3 flex-1 mb-10 text-sm text-foreground/65">
                        {(canBuy
                          ? [
                              [QrCode, "QR Code individual e seguro"],
                              [Mail, "Ingresso enviado no seu e-mail"],
                              [ShieldCheck, "Pix ou cartão via Mercado Pago"],
                            ]
                          : [
                              [Check, "Entrada individual"],
                              [FaWhatsapp, "Confirmação pelo WhatsApp"],
                            ]
                        ).map(([Icon, text]: any) => (
                          <li key={text} className="flex items-center gap-3">
                            <Icon size={15} className="text-primary shrink-0" /> {text}
                          </li>
                        ))}
                      </ul>
                      {canBuy ? (
                        <Link
                          href={`/ingressos?tipo=${t.id}`}
                          data-testid={`button-pricing-${t.name.toLowerCase()}`}
                          className={`group relative overflow-hidden w-full text-center uppercase tracking-[0.25em] text-xs font-bold py-4 transition-all ${
                            hl ? "bg-gold-gradient text-black" : "border border-primary/50 text-primary hover:bg-primary hover:text-black"
                          }`}
                        >
                          <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                          <span className="relative">Comprar agora</span>
                        </Link>
                      ) : (
                        <a
                          href={whatsappLink(`Olá! Quero comprar um ingresso ${t.name} (${brl(t.price)}).`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`button-pricing-${t.name.toLowerCase()}`}
                          className="w-full text-center uppercase tracking-[0.25em] text-xs font-bold py-4 border border-primary/50 text-primary hover:bg-primary hover:text-black transition-colors"
                        >
                          {t.soldOut ? "Lista de espera" : "Reservar no WhatsApp"}
                        </a>
                      )}
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        )}

        {!loading && tickets.length === 0 && (
          <div className="text-center py-20 border border-white/10 text-foreground/40 text-sm uppercase tracking-widest max-w-xl mx-auto">
            Valores em breve
          </div>
        )}

        <p className="text-center text-foreground/35 text-xs mt-12 max-w-xl mx-auto">
          Preços sujeitos a alteração em datas especiais. Entrada somente para maiores de 18 anos com documento com foto.
        </p>
      </div>
    </section>
  );
}
