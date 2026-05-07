import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const plans = [
  {
    title: "Solteira",
    price: "R$ 80",
    description: "Para mulheres solteiras",
    features: ["Entrada individual", "Consumação mínima inclusa", "Acesso a todas as áreas", "Drink de boas-vindas"],
    highlight: false,
  },
  {
    title: "Casal",
    price: "R$ 180",
    description: "Para casais",
    features: ["Entrada do casal", "Open drink básico incluso", "Acesso a todas as áreas", "Mesa reservada"],
    highlight: false,
  },
  {
    title: "VIP Casal",
    price: "R$ 350",
    description: "Experiência premium",
    features: ["Entrada do casal", "Open bar premium completo", "Área VIP exclusiva", "Mesa reservada", "Serviço de mordomo", "Prioridade na entrada"],
    highlight: true,
  },
  {
    title: "Solteiro",
    price: "R$ 220",
    description: "Para homens solteiros",
    features: ["Entrada individual", "Consumação mínima inclusa", "Acesso a todas as áreas", "Sujeito à disponibilidade"],
    highlight: false,
  },
];

export default function Pricing() {
  return (
    <section id="precos" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">Valores</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">Preços</h2>
          <div className="w-16 h-px bg-primary mx-auto mb-6" />
          <p className="text-foreground/60 max-w-xl mx-auto text-sm">
            Preços sujeitos a alterações em datas especiais. Reservas antecipadas garantem sua entrada.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              viewport={{ once: true }}
              data-testid={`card-pricing-${plan.title.toLowerCase()}`}
              className={`relative flex flex-col p-8 border transition-all duration-300 ${
                plan.highlight
                  ? "border-primary bg-primary/5 shadow-[0_0_30px_rgba(203,165,78,0.15)]"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-primary text-primary-foreground text-xs uppercase tracking-widest px-4 py-1 font-bold">
                    Recomendado
                  </span>
                </div>
              )}

              <h3 className={`font-display text-3xl mb-1 ${plan.highlight ? "text-primary" : "text-foreground"}`}>
                {plan.title}
              </h3>
              <p className="text-foreground/50 text-xs uppercase tracking-widest mb-6">{plan.description}</p>
              <p className="text-4xl font-bold text-foreground mb-8">{plan.price}</p>

              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-foreground/70">
                    <Check size={14} className="text-primary mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                data-testid={`button-pricing-${plan.title.toLowerCase()}`}
                className={`w-full rounded-none uppercase tracking-widest text-sm font-bold ${
                  plan.highlight
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                    : "bg-transparent border border-primary/40 hover:border-primary hover:bg-primary/5 text-primary"
                }`}
              >
                Reservar
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
