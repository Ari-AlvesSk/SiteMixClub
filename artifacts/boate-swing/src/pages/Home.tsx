import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Ticket } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Ambientes from "@/components/sections/Ambientes";
import Gallery from "@/components/sections/Gallery";
import Pricing from "@/components/sections/Pricing";
import FAQ from "@/components/sections/FAQ";
import Events from "@/components/sections/Events";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/layout/Footer";
import { AgeGate, CustomCursor, ScrollProgress } from "@/components/fx/Effects";
import { whatsappLink } from "@/lib/api";

function FloatingActions() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3"
        >
          <a
            href={whatsappLink("Olá! Vim pelo site da Mix Club.")}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar no WhatsApp"
            className="relative w-14 h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-[0_8px_30px_rgba(37,211,102,0.35)] hover:scale-110 transition-transform"
          >
            <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-25" />
            <FaWhatsapp size={28} className="relative" />
          </a>
          <Link
            href="/ingressos"
            className="sm:hidden inline-flex items-center gap-2 bg-gold-gradient text-black font-bold uppercase tracking-[0.2em] text-[11px] px-5 py-4 shadow-[0_8px_30px_rgba(203,165,78,0.35)]"
          >
            <Ticket size={15} /> Ingresso
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#0b0b0b] grain">
      <ScrollProgress />
      <CustomCursor />
      <AgeGate />
      <Navbar />
      <main className="flex-1">
        <Hero />
        <About />
        <Ambientes />
        <Pricing />
        <Events />
        <Gallery />
        <FAQ />
        <Contact />
      </main>
      <Footer />
      <FloatingActions />
    </div>
  );
}
