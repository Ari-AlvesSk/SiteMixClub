import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  {
    q: "O que é uma boate de swing?",
    a: "Uma boate de swing é um espaço para adultos que praticam ou têm curiosidade sobre o estilo de vida liberal. É um ambiente seguro, discreto e respeitoso onde casais e solteiros podem socializar, dançar e, se desejarem, interagir com outras pessoas em um contexto consensual."
  },
  {
    q: "O ambiente é seguro e discreto?",
    a: "Sim. A Mix preza pela segurança e discrição acima de tudo. Temos equipe treinada, câmeras de segurança nas áreas externas e um rigoroso controle de acesso. Fotografias e gravações são estritamente proibidas dentro do estabelecimento."
  },
  {
    q: "Qual é o dress code?",
    a: "Pedimos que os frequentadores venham bem arrumados. Sugerimos trajes sociais ou sensuais. Jeans, bermudas, chinelos e bonés não são permitidos. Roupas de banho e lingerie são bem-vindas nas áreas internas. Afinal, você merece um ambiente à altura."
  },
  {
    q: "Posso ir sozinho(a)?",
    a: "Mulheres solteiras são bem-vindas em todas as noites. Homens solteiros podem frequentar mediante disponibilidade — recomendamos reserva antecipada. A entrada de homens solteiros está condicionada ao equilíbrio do público."
  },
  {
    q: "O que acontece lá dentro?",
    a: "A Mix é um espaço com bar, pista de dança, área de lounge e áreas reservadas para quem desejar mais privacidade. Ninguém é obrigado a fazer nada — o respeito ao limite alheio é nossa regra número um. Você pode simplesmente curtir a festa ou ir além, sempre com consentimento mútuo."
  },
  {
    q: "Como funciona a reserva?",
    a: "Você pode entrar em contato pelo WhatsApp ou formulário de contato para reservar sua entrada. A reserva garante sua vaga e evita filas. Em datas especiais, a reserva antecipada é obrigatória."
  },
  {
    q: "Quais são as regras principais?",
    a: "Respeito acima de tudo: qualquer interação deve ser consensual. Não é permitido insistir após um 'não'. Proibido fotografar ou gravar. Comportamento inadequado resulta em expulsão imediata sem reembolso. Tratamos todos com igualdade e dignidade."
  },
  {
    q: "É proibido para menores de idade?",
    a: "Sim, absolutamente. A Mix é exclusiva para maiores de 18 anos. Documento de identidade com foto é obrigatório na entrada. Sem exceções."
  }
];

export default function FAQ() {
  return (
    <section id="primeira-vez" className="py-24 bg-card">
      <div className="container mx-auto px-4 md:px-6 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">Guia do Iniciante</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">Primeira Vez?</h2>
          <div className="w-16 h-px bg-primary mx-auto mb-6" />
          <p className="text-foreground/60 text-sm">
            Tire suas principais dúvidas antes de vir nos visitar.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
        >
          <Accordion type="single" collapsible className="space-y-2">
            {faqs.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`item-${i}`}
                data-testid={`accordion-faq-${i}`}
                className="border border-border bg-background px-6 data-[state=open]:border-primary/50"
              >
                <AccordionTrigger className="text-left text-foreground hover:text-primary hover:no-underline py-5 text-sm uppercase tracking-wide font-medium">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-foreground/60 text-sm leading-relaxed pb-5">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
}
