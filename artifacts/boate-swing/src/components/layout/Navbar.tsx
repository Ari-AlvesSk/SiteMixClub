import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Início", href: "#inicio" },
    { name: "Sobre a Casa", href: "#sobre" },
    { name: "Fotos", href: "#fotos" },
    { name: "Preços", href: "#precos" },
    { name: "Primeira Vez?", href: "#primeira-vez" },
    { name: "Festas", href: "#festas" },
    { name: "Equipe", href: "#equipe" },
    { name: "Contato", href: "#contato" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-background/95 backdrop-blur-md border-b border-primary/20 py-3 shadow-lg shadow-black/50"
          : "bg-transparent py-5"
      }`}
    >
      <div className="container mx-auto px-4 md:px-6 flex items-center justify-between relative">

        {/* Logo */}
        <a
          href="#inicio"
          className="text-3xl md:text-4xl font-display text-primary tracking-wider drop-shadow-md shrink-0 z-10"
          data-testid="link-home-logo"
        >
          Mix Club
        </a>

        {/* Desktop Nav — absolutely centered */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7 absolute left-1/2 -translate-x-1/2">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="text-xs xl:text-sm font-medium text-foreground/90 hover:text-primary transition-colors uppercase tracking-widest whitespace-nowrap"
              data-testid={`link-nav-${link.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            >
              {link.name}
            </a>
          ))}
        </nav>

        {/* Right spacer (desktop) + Mobile Toggle */}
        <div className="shrink-0 z-10">
          <button
            className="lg:hidden text-primary p-2 hover:bg-white/5 rounded transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            data-testid="button-mobile-menu"
            aria-label="Menu"
          >
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div
        className={`lg:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          isMobileMenuOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="bg-background/97 backdrop-blur-xl border-b border-primary/20 px-6 pb-4 pt-2 flex flex-col shadow-2xl">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="text-base font-medium text-foreground/90 hover:text-primary transition-colors py-3 uppercase tracking-widest border-b border-white/5 last:border-0"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {link.name}
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}
