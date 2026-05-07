import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useListTickets } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";

const WHATSAPP = "5562991597134";

function openWhatsApp(name: string, price: number) {
  const formatted = price.toFixed(2).replace(".", ",");
  const text = `Olá! Quero comprar um ingresso ${name} por R$ ${formatted}.`;
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank");
}

export default function Pricing() {
  const { data: tickets, isLoading } = useListTickets();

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
            Preços sujeitos a alterações em datas especiais. Clique em "Reservar" para falar direto no WhatsApp.
          </p>
        </motion.div>

        {isLoading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-border bg-card p-8 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-10 w-full mt-4" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && Array.isArray(tickets) && tickets.length > 0 && (
          <div className={`grid gap-6 max-w-5xl mx-auto ${tickets.length === 1 ? "max-w-sm" : tickets.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {tickets.map((ticket, i) => {
              const isHighlight = i === Math.floor(tickets.length / 2);
              return (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  viewport={{ once: true }}
                  data-testid={`card-pricing-${ticket.name.toLowerCase()}`}
                  className={`relative flex flex-col p-8 border transition-all duration-300 ${
                    isHighlight
                      ? "border-primary bg-primary/5 shadow-[0_0_30px_rgba(203,165,78,0.15)]"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  {isHighlight && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-primary text-primary-foreground text-xs uppercase tracking-widest px-4 py-1 font-bold">
                        Recomendado
                      </span>
                    </div>
                  )}

                  <h3 className={`font-display text-3xl mb-1 ${isHighlight ? "text-primary" : "text-foreground"}`}>
                    {ticket.name}
                  </h3>
                  <p className="text-foreground/50 text-xs uppercase tracking-widest mb-6">{ticket.description}</p>
                  <p className="text-4xl font-bold text-foreground mb-8">
                    R$ {ticket.price.toFixed(2).replace(".", ",")}
                  </p>

                  <ul className="space-y-3 flex-1 mb-8">
                    <li className="flex items-start gap-2 text-sm text-foreground/70">
                      <Check size={14} className="text-primary mt-0.5 shrink-0" />
                      Entrada individual
                    </li>
                    <li className="flex items-start gap-2 text-sm text-foreground/70">
                      <Check size={14} className="text-primary mt-0.5 shrink-0" />
                      Confirmação via WhatsApp
                    </li>
                  </ul>

                  <Button
                    data-testid={`button-pricing-${ticket.name.toLowerCase()}`}
                    onClick={() => openWhatsApp(ticket.name, ticket.price)}
                    className={`w-full rounded-none uppercase tracking-widest text-sm font-bold ${
                      isHighlight
                        ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                        : "bg-transparent border border-primary/40 hover:border-primary hover:bg-primary/5 text-primary"
                    }`}
                  >
                    Reservar
                  </Button>
                </motion.div>
              );
            })}
          </div>
        )}

        {!isLoading && (!Array.isArray(tickets) || tickets.length === 0) && (
          <div className="text-center py-20 border border-border text-foreground/30 text-sm uppercase tracking-widest">
            Preços em breve
          </div>
        )}
      </div>
    </section>
  );
}
