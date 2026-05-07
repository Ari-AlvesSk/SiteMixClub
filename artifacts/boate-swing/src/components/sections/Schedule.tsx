import { motion } from "framer-motion";

const schedule = [
  {
    day: "Quarta-Feira",
    time: "21h às 04h",
    theme: "Noite Liberal",
    description: "A noite mais intimista da semana. Ambiente reservado para casais e solteiras.",
    tag: "Entrada Facilitada",
  },
  {
    day: "Quinta-Feira",
    time: "21h às 04h",
    theme: "Night Mix",
    description: "Open drink premium e música selecionada. Casais e solteiras bem-vindas.",
    tag: "Open Drink",
  },
  {
    day: "Sexta-Feira",
    time: "22h às 05h",
    theme: "Sexta Proibida",
    description: "A noite começa a esquentar. DJ residente e shows temáticos ao vivo.",
    tag: "Show ao Vivo",
  },
  {
    day: "Sábado",
    time: "22h às 05h",
    theme: "Grande Mix",
    description: "A noite mais movimentada da semana. Open bar completo e área VIP exclusiva.",
    tag: "Open Bar",
  },
];

export default function Schedule() {
  return (
    <section id="programacao" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">Agenda Semanal</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">Programação</h2>
          <div className="w-16 h-px bg-primary mx-auto" />
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {schedule.map((item, i) => (
            <motion.div
              key={item.day}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              viewport={{ once: true }}
              data-testid={`card-schedule-${i}`}
              className="bg-card border border-border hover:border-primary/50 transition-colors duration-300 p-8 group"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-primary text-sm uppercase tracking-widest font-medium mb-1">{item.day}</h3>
                  <p className="text-foreground/50 text-sm">{item.time}</p>
                </div>
                <span className="text-xs uppercase tracking-widest text-primary/80 border border-primary/30 px-2 py-1">
                  {item.tag}
                </span>
              </div>
              <h4 className="font-display text-2xl text-foreground mb-3 group-hover:text-primary transition-colors">
                {item.theme}
              </h4>
              <p className="text-foreground/60 text-sm leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
