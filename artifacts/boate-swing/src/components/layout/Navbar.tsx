import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Ticket } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const navLinks = [
  { name: "A Casa", href: "#sobre" },
  { name: "Ambientes", href: "#ambientes" },
  { name: "Fotos", href: "#fotos" },
  { name: "Ingressos", href: "#ingressos" },
  { name: "Festas", href: "#festas" },
  { name: "Primeira vez?", href: "#primeira-vez" },
  { name: "Contato", href: "#contato" },
];

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(`#${e.target.id}`)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    navLinks.forEach((l) => {
      const el = document.querySelector(l.href);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled || open ? "bg-[#0b0b0b]/85 backdrop-blur-xl border-b border-primary/15 py-2.5" : "bg-transparent py-5"
      }`}
    >
      <div className="container mx-auto px-4 md:px-6 flex items-center justify-between gap-6 relative z-10">
        <a href="#inicio" className="shrink-0" data-testid="link-home-logo" aria-label="Mix Club — início">
          <Logo size={isScrolled ? 36 : 42} />
        </a>

        <nav className="hidden xl:flex items-center gap-7">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`relative text-[11px] font-semibold uppercase tracking-[0.25em] transition-colors py-2 ${
                active === link.href ? "text-primary" : "text-foreground/70 hover:text-foreground"
              }`}
            >
              {link.name}
              {active === link.href && (
                <motion.span layoutId="nav-underline" className="absolute left-0 right-0 -bottom-0.5 h-px bg-primary" />
              )}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/ingressos"
            className="hidden sm:inline-flex items-center gap-2 bg-gold-gradient text-black font-bold uppercase tracking-[0.2em] text-[11px] px-5 py-3 shadow-[0_0_24px_rgba(203,165,78,0.25)] hover:shadow-[0_0_36px_rgba(203,165,78,0.45)] transition-shadow"
            data-testid="button-nav-ingressos"
          >
            <Ticket size={14} />
            Comprar ingresso
          </Link>
          <button
            className="xl:hidden text-primary p-2 border border-primary/30 hover:bg-primary/10 transition-colors"
            onClick={() => setOpen(!open)}
            data-testid="button-mobile-menu"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, clipPath: "circle(0% at 100% 0%)" }}
            animate={{ opacity: 1, clipPath: "circle(150% at 100% 0%)" }}
            exit={{ opacity: 0, clipPath: "circle(0% at 100% 0%)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="xl:hidden fixed inset-0 h-[100svh] bg-[#0b0b0b] flex flex-col justify-center px-8"
          >
            <nav className="flex flex-col gap-1">
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                  className="font-display text-4xl text-foreground/85 hover:text-primary py-2 transition-colors"
                >
                  {link.name}
                </motion.a>
              ))}
            </nav>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-10">
              <Link
                href="/ingressos"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 bg-gold-gradient text-black font-bold uppercase tracking-[0.2em] text-xs px-6 py-4"
              >
                <Ticket size={16} /> Comprar ingresso
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
