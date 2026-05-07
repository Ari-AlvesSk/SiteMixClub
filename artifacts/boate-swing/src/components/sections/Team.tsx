import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Lock } from "lucide-react";

export default function Team() {
  const [, setLocation] = useLocation();

  return (
    <section id="equipe" className="py-24 bg-card">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">Quem somos</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">Nossa Equipe</h2>
          <div className="w-16 h-px bg-primary mx-auto" />
        </motion.div>

        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <p className="text-foreground/70 text-base leading-relaxed mb-4">
              Somos uma equipe dedicada e apaixonada por proporcionar a melhor experiência do entretenimento adulto em Aparecida de Goiânia. 
              Com anos de experiência no setor, cada membro da equipe Mix foi cuidadosamente selecionado para garantir 
              que cada noite seja inesquecível.
            </p>
            <p className="text-foreground/50 text-sm leading-relaxed">
              Nosso compromisso é com o respeito, a discrição e a excelência em cada detalhe. 
              Da equipe de segurança ao atendimento no bar — todos estamos aqui para que você viva a melhor noite da sua vida.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            viewport={{ once: true }}
            className="border border-border bg-background p-10 text-center"
          >
            <div className="w-14 h-14 border border-primary/40 flex items-center justify-center mx-auto mb-6">
              <Lock className="text-primary" size={22} />
            </div>
            <h3 className="font-display text-3xl text-foreground mb-3">Acesso Restrito</h3>
            <p className="text-foreground/50 text-sm mb-8 max-w-sm mx-auto">
              Membros da equipe: acesse o painel administrativo para gerenciar as publicações da casa.
            </p>
            <Button
              data-testid="button-team-admin-login"
              onClick={() => setLocation("/admin")}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-sm font-bold px-8 py-5"
            >
              Login da Equipe
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
