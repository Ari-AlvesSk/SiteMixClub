import { Link } from "wouter";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { INSTAGRAM_URL, whatsappLink } from "@/lib/api";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative bg-[#080808] border-t border-primary/15 overflow-hidden">
      <div className="absolute -right-24 -bottom-24 opacity-[0.04] pointer-events-none">
        <LogoMark size={460} />
      </div>
      <div className="relative container mx-auto px-4 md:px-6 py-16">
        <div className="grid md:grid-cols-3 gap-12 items-start">
          <div>
            <a href="#inicio" data-testid="link-footer-logo">
              <Logo size={46} showTagline />
            </a>
            <p className="text-foreground/40 text-sm mt-6 max-w-xs leading-relaxed">
              Balada liberal para casais e solteiros. Luxo, segurança e discrição em Aparecida de Goiânia.
            </p>
          </div>

          <nav className="grid grid-cols-2 gap-x-8 gap-y-3 text-[11px] uppercase tracking-[0.3em]">
            {[
              ["A Casa", "#sobre"],
              ["Ambientes", "#ambientes"],
              ["Fotos", "#fotos"],
              ["Ingressos", "#ingressos"],
              ["Festas", "#festas"],
              ["Primeira vez?", "#primeira-vez"],
              ["Contato", "#contato"],
            ].map(([label, href]) => (
              <a key={href} href={href} className="text-foreground/45 hover:text-primary transition-colors">
                {label}
              </a>
            ))}
            <Link href="/ingressos" className="text-primary hover:text-foreground transition-colors">
              Comprar ingresso
            </Link>
          </nav>

          <div className="md:text-right">
            <p className="text-[10px] uppercase tracking-[0.35em] text-foreground/35 mb-4">Siga e fale com a gente</p>
            <div className="flex md:justify-end gap-3">
              {INSTAGRAM_URL && (<a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-11 h-11 border border-white/10 hover:border-primary flex items-center justify-center text-foreground/50 hover:text-primary transition-colors"
                data-testid="link-footer-instagram"
              >
                <FaInstagram size={18} />
              </a>)}
              <a
                href={whatsappLink("Olá!")}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-11 h-11 border border-white/10 hover:border-[#25D366] flex items-center justify-center text-foreground/50 hover:text-[#25D366] transition-colors"
                data-testid="link-footer-whatsapp"
              >
                <FaWhatsapp size={18} />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4 text-[10px] uppercase tracking-[0.3em] text-foreground/25">
          <p>&copy; {year} Mix Club — Proibido para menores de 18 anos</p>
          <div className="flex gap-6">
            <Link href="/portaria" className="hover:text-primary transition-colors">Portaria</Link>
            <Link href="/admin" className="hover:text-primary transition-colors">Equipe</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
