import { motion } from "framer-motion";
import { FaWhatsapp, FaInstagram, FaFacebook, FaYoutube } from "react-icons/fa";
import { MapPin, Phone, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Contact() {
  return (
    <section id="contato" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">
            Fale Conosco
          </p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">
            Contato
          </h2>
          <div className="w-16 h-px bg-primary mx-auto" />
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          {/* Left: Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <div>
              <h3 className="font-display text-2xl text-primary mb-6">
                Informações
              </h3>
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-foreground/80 text-sm">
                      R. Goiás, Qd 32 - lote 15 - Nossa Sra. de Lourdes
                    </p>
                    <p className="text-foreground/50 text-xs mt-0.5">
                      Aparecida de Goiânia - GO — CEP 74922-340
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Phone size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-foreground/80 text-sm">(62) 9159-7134</p>
                    <p className="text-foreground/50 text-xs mt-0.5">
                      WhatsApp disponível
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Clock size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-foreground/80 text-sm">
                      SEX — SAB: 22h às 04h
                    </p>
                    <p className="text-foreground/50 text-xs mt-0.5">
                      DOM — QUI: Fechado
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl text-foreground mb-4">
                Redes Sociais
              </h3>
              <div className="flex items-center gap-4">
                <a
                  href="#"
                  data-testid="link-social-instagram"
                  className="w-10 h-10 border border-border hover:border-primary flex items-center justify-center text-foreground/60 hover:text-primary transition-all duration-200"
                  aria-label="Instagram"
                >
                  <FaInstagram size={18} />
                </a>
                <a
                  href="#"
                  data-testid="link-social-facebook"
                  className="w-10 h-10 border border-border hover:border-primary flex items-center justify-center text-foreground/60 hover:text-primary transition-all duration-200"
                  aria-label="Facebook"
                >
                  <FaFacebook size={18} />
                </a>
                <a
                  href="#"
                  data-testid="link-social-youtube"
                  className="w-10 h-10 border border-border hover:border-primary flex items-center justify-center text-foreground/60 hover:text-primary transition-all duration-200"
                  aria-label="YouTube"
                >
                  <FaYoutube size={18} />
                </a>
              </div>
            </div>

            <a
              href="https://wa.me/556291597134"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-whatsapp"
            >
              <Button className="bg-green-700 hover:bg-green-600 text-white rounded-none uppercase tracking-widest text-sm font-bold px-6 py-5 flex items-center gap-2">
                <FaWhatsapp size={18} />
                Chamar no WhatsApp
              </Button>
            </a>
          </motion.div>

          {/* Right: Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            viewport={{ once: true }}
          >
            <h3 className="font-display text-2xl text-primary mb-6">
              Envie uma Mensagem
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
              }}
              className="space-y-4"
              data-testid="form-contact"
            >
              <div>
                <input
                  type="text"
                  placeholder="Seu nome"
                  data-testid="input-contact-name"
                  className="w-full bg-card border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/30 text-sm transition-colors"
                />
              </div>
              <div>
                <input
                  type="email"
                  placeholder="Seu e-mail"
                  data-testid="input-contact-email"
                  className="w-full bg-card border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/30 text-sm transition-colors"
                />
              </div>
              <div>
                <textarea
                  placeholder="Sua mensagem"
                  rows={5}
                  data-testid="textarea-contact-message"
                  className="w-full bg-card border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/30 text-sm transition-colors resize-none"
                />
              </div>
              <Button
                type="submit"
                data-testid="button-contact-submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-sm font-bold py-5"
              >
                Enviar Mensagem
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
