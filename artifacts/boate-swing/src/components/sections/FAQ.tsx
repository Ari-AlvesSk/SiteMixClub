import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { SectionTitle } from "@/components/fx/Effects";

const faqs = [
  {
    q: "O que é uma boate de swing?",
    a: "É um espaço para adultos que praticam ou têm curiosidade sobre o estilo de vida liberal. Um ambiente seguro, discreto e respeitoso onde casais e solteiros podem socializar, dançar e, se desejarem, interagir com outras pessoas de forma consensual.",
  },
  {
    q: "O ambiente é seguro e discreto?",
    a: "Sim. A Mix preza pela segurança e discrição acima de tudo. Temos equipe treinada, câmeras nas áreas externas e controle rigoroso de acesso. Fotografias e gravações são estritamente proibidas dentro da casa.",
  },
  {
    q: "Como funciona o ingresso online?",
    a: "Você escolhe o ingresso, informa seus dados e paga com Pix ou cartão pelo Mercado Pago. Assim que o pagamento é aprovado, o ingresso com QR Code chega no seu e-mail. Na portaria, basta mostrar o QR Code e um documento com foto. Cada QR Code vale para uma única entrada.",
  },
  {
    q: "Qual é o dress code?",
    a: "Venha bem arrumado: trajes sociais ou sensuais. Jeans, bermudas, chinelos e bonés não são permitidos. Lingerie é bem-vinda nas áreas internas.",
  },
  {
    q: "Posso ir sozinho(a)?",
    a: "Mulheres solteiras são bem-vindas em todas as noites. Homens solteiros podem frequentar mediante disponibilidade — recomendamos reserva antecipada, pois a entrada depende do equilíbrio do público.",
  },
  {
    q: "O que acontece lá dentro?",
    a: "Bar, pista de dança, lounge e áreas reservadas para quem deseja mais privacidade. Ninguém é obrigado a nada — o respeito ao limite de cada um é a regra número um. Você pode só curtir a festa ou ir além, sempre com consentimento mútuo.",
  },
  {
    q: "Quais são as regras principais?",
    a: "Respeito acima de tudo: qualquer interação precisa ser consensual e um “não” encerra o assunto. Proibido fotografar ou gravar. Comportamento inadequado resulta em saída imediata, sem reembolso.",
  },
  {
    q: "Menores de idade podem entrar?",
    a: "Não. A Mix é exclusiva para maiores de 18 anos. Documento de identidade com foto é obrigatório na entrada, sem exceções.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="primeira-vez" className="py-24 md:py-36 bg-[#0d0d0d]">
      <div className="container mx-auto px-4 md:px-6 grid lg:grid-cols-[1fr_1.4fr] gap-12 lg:gap-20 max-w-6xl">
        <div className="lg:sticky lg:top-28 self-start">
          <div className="lg:text-left">
            <SectionTitle kicker="Guia do iniciante" title="Primeira vez?">
              Tudo o que você precisa saber antes de vir. Ficou alguma dúvida? Chama a gente no WhatsApp.
            </SectionTitle>
          </div>
        </div>

        <div className="space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <motion.div
                key={f.q}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                data-testid={`accordion-faq-${i}`}
                className={`border transition-colors ${isOpen ? "border-primary/60 bg-primary/[0.04]" : "border-white/10 bg-[#0b0b0b] hover:border-white/25"}`}
              >
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-center justify-between gap-6 text-left px-6 py-5"
                  aria-expanded={isOpen}
                >
                  <span className="flex items-center gap-5">
                    <span className="font-display text-primary/60 text-lg w-6">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`text-sm md:text-base font-semibold ${isOpen ? "text-primary" : "text-foreground/85"}`}>{f.q}</span>
                  </span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className="text-primary shrink-0">
                    <Plus size={20} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-6 pl-[4.25rem] text-foreground/60 text-sm leading-relaxed">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
