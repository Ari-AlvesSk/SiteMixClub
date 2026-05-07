import { FaInstagram, FaFacebook, FaYoutube, FaWhatsapp } from "react-icons/fa";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-card border-t border-border py-12">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left">
            <a href="#inicio" className="font-display text-4xl text-primary block mb-2" data-testid="link-footer-logo">
              Mix
            </a>
            <p className="text-foreground/40 text-xs uppercase tracking-widest">
              Goiânia, GO — 18+
            </p>
          </div>

          <div className="flex flex-col items-center gap-4">
            <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              {["Início", "Sobre", "Programação", "Fotos", "Preços", "Festas", "Equipe", "Contato"].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(/í/g,"i").replace(/ç/g,"c").replace(/ã/g,"a").replace(/é/g,"e").replace(/ó/g,"o")}`}
                  className="text-foreground/40 hover:text-primary text-xs uppercase tracking-widest transition-colors"
                >
                  {item}
                </a>
              ))}
              <a href="/admin" className="text-foreground/20 hover:text-primary text-xs uppercase tracking-widest transition-colors">Admin</a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <a href="#" aria-label="Instagram" className="w-9 h-9 border border-border hover:border-primary flex items-center justify-center text-foreground/40 hover:text-primary transition-all duration-200" data-testid="link-footer-instagram">
              <FaInstagram size={16} />
            </a>
            <a href="#" aria-label="Facebook" className="w-9 h-9 border border-border hover:border-primary flex items-center justify-center text-foreground/40 hover:text-primary transition-all duration-200" data-testid="link-footer-facebook">
              <FaFacebook size={16} />
            </a>
            <a href="#" aria-label="YouTube" className="w-9 h-9 border border-border hover:border-primary flex items-center justify-center text-foreground/40 hover:text-primary transition-all duration-200" data-testid="link-footer-youtube">
              <FaYoutube size={16} />
            </a>
            <a
              href="https://wa.me/5562991597134"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="w-9 h-9 border border-border hover:border-green-500 flex items-center justify-center text-foreground/40 hover:text-green-500 transition-all duration-200"
              data-testid="link-footer-whatsapp"
            >
              <FaWhatsapp size={16} />
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border/50 text-center">
          <p className="text-foreground/25 text-xs uppercase tracking-widest">
            &copy; {year} Mix Club. Todos os direitos reservados. Proibido para menores de 18 anos.
          </p>
        </div>
      </div>
    </footer>
  );
}
