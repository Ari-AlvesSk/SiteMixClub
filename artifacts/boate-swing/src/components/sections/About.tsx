import { motion } from "framer-motion";

export default function About() {
  return (
    <section id="sobre" className="py-24 md:py-32 bg-background relative overflow-hidden">
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-display text-primary mb-8">Sobre a Casa</h2>
            <div className="w-24 h-1 bg-primary mx-auto mb-12 opacity-50" />
            
            <p className="text-lg md:text-xl text-foreground/80 mb-8 leading-relaxed font-light">
              A <strong className="text-primary font-display text-2xl px-1">Mix Club</strong> é o seu refúgio exclusivo em Aparecida de Goiânia. Projetada para proporcionar experiências inesquecíveis, nossa boate oferece um ambiente luxuoso, intimista e absolutamente seguro para casais e solteiros que desejam explorar suas fantasias com total liberdade.
            </p>
            <p className="text-lg md:text-xl text-foreground/80 mb-12 leading-relaxed font-light">
              Com uma decoração opulenta, iluminação dramática e um serviço de bar premium, garantimos a discrição e o respeito que você merece. Nossa equipe é rigorosamente treinada para manter a excelência em cada detalhe.
            </p>
            
            <div className="inline-block border border-primary/30 p-8 bg-card shadow-2xl relative">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary -translate-x-1 -translate-y-1" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary translate-x-1 -translate-y-1" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary -translate-x-1 translate-y-1" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary translate-x-1 translate-y-1" />
              
              <h3 className="text-xl font-display text-primary mb-4">Informações</h3>
              <p className="text-foreground mb-2">R. Goiás, Qd 32 - lote 15 - Nossa Sra. de Lourdes, Aparecida de Goiânia - GO</p>
              <p className="text-foreground/70">Funcionamento: Quarta a Sábado, das 20h às 05h</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
