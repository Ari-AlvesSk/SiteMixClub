import { useState } from "react";
import { motion } from "framer-motion";
import { FaWhatsapp, FaInstagram } from "react-icons/fa";
import { MapPin, Phone, Clock, Navigation, Send } from "lucide-react";
import { SectionTitle } from "@/components/fx/Effects";
import { INSTAGRAM_URL, whatsappLink } from "@/lib/api";

const ADDRESS = "R. Goiás, Qd 32 - Lote 15 - Nossa Sra. de Lourdes, Aparecida de Goiânia - GO, 74922-340";
const MAPS_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(ADDRESS)}&output=embed`;
const MAPS_ROUTE = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ADDRESS)}`;

export default function Contact() {
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  return (
    <section id="contato" className="py-24 md:py-36 bg-[#0b0b0b]">
      <div className="container mx-auto px-4 md:px-6">
        <SectionTitle kicker="Fale com a gente" title="Contato" />

        <div className="grid lg:grid-cols-[1fr_1.2fr] gap-6 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className="border border-white/10 bg-[#0d0d0d] p-8 md:p-10 flex flex-col"
          >
            <div className="space-y-7 flex-1">
              {[
                { icon: MapPin, t: "R. Goiás, Qd 32 - Lote 15 - Nossa Sra. de Lourdes", s: "Aparecida de Goiânia - GO — CEP 74922-340" },
                { icon: Phone, t: "(62) 9159-7134", s: "WhatsApp disponível" },
                { icon: Clock, t: "Sexta e sábado — 22h às 04h", s: "Domingo a quinta: fechado" },
              ].map(({ icon: Icon, t, s }) => (
                <div key={t} className="flex items-start gap-5">
                  <div className="w-11 h-11 border border-primary/30 flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-foreground/85 text-sm">{t}</p>
                    <p className="text-foreground/45 text-xs mt-1">{s}</p>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const text = `Olá! ${name ? `Sou ${name}. ` : ""}${msg || "Gostaria de mais informações."}`;
                window.open(whatsappLink(text), "_blank", "noopener");
              }}
              className="mt-10 pt-8 border-t border-white/10 space-y-3"
              data-testid="form-contact"
            >
              <p className="text-[10px] uppercase tracking-[0.35em] text-primary mb-2">Mande uma mensagem</p>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" className="mix-input" data-testid="input-contact-name" />
              <textarea
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                placeholder="Sua mensagem"
                rows={3}
                className="mix-input resize-none"
                data-testid="textarea-contact-message"
              />
              <button
                type="submit"
                data-testid="button-contact-submit"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#1f7a46] hover:bg-[#23904f] text-white uppercase tracking-[0.25em] text-xs font-bold py-4 transition-colors"
              >
                <FaWhatsapp size={16} /> Enviar pelo WhatsApp <Send size={13} />
              </button>
            </form>

            <div className="flex items-center gap-3 mt-6">
              {INSTAGRAM_URL && (<a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 border border-white/10 hover:border-primary flex items-center justify-center text-foreground/60 hover:text-primary transition-colors"
              >
                <FaInstagram size={17} />
              </a>)}
              <a
                href={whatsappLink("Olá!")}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                data-testid="link-whatsapp"
                className="w-10 h-10 border border-white/10 hover:border-[#25D366] flex items-center justify-center text-foreground/60 hover:text-[#25D366] transition-colors"
              >
                <FaWhatsapp size={17} />
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            viewport={{ once: true }}
            className="relative min-h-[420px] border border-primary/25 overflow-hidden group"
          >
            <iframe
              title="Mapa — Mix Club"
              src={MAPS_EMBED}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 w-full h-full [filter:grayscale(1)_invert(0.92)_contrast(0.9)_sepia(0.25)] group-hover:[filter:grayscale(0.4)_invert(0.92)_contrast(0.95)_sepia(0.15)] transition-[filter] duration-700"
            />
            <a
              href={MAPS_ROUTE}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-5 left-5 inline-flex items-center gap-2 bg-gold-gradient text-black uppercase tracking-[0.25em] text-[11px] font-bold px-5 py-3.5 shadow-xl"
            >
              <Navigation size={14} /> Como chegar
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
