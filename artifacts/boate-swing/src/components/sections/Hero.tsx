import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useListPosts } from "@workspace/api-client-react";
import { Calendar } from "lucide-react";
import heroImg from "@/assets/images/hero.png";

function formatEventDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

export default function Hero() {
  const { data: postsData } = useListPosts();
  const posts = Array.isArray(postsData) ? postsData : [];

  const now = Date.now();
  const nextPost = posts
    .filter((p) => p.eventDate && new Date(p.eventDate).getTime() > now)
    .sort((a, b) => new Date(a.eventDate!).getTime() - new Date(b.eventDate!).getTime())[0];

  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Fade + move up as user scrolls (fully hidden after 300px)
  const scrollProgress = Math.min(scrollY / 300, 1);
  const titleOpacity = 1 - scrollProgress;
  const titleTranslateY = scrollProgress * -60;

  return (
    <section id="inicio" className="relative h-[100dvh] flex items-center justify-center overflow-hidden bg-background">
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-50"
          style={{ backgroundImage: `url(${heroImg})` }}
        />
        <div className="absolute inset-0 bg-background/70" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      <div className="relative z-10 container mx-auto px-4 text-center">
        {/* Title — pushed down from navbar, fades out on scroll */}
        <div
          style={{
            opacity: titleOpacity,
            transform: `translateY(${titleTranslateY}px)`,
            transition: "opacity 0.05s linear, transform 0.05s linear",
            willChange: "opacity, transform",
          }}
        >
          <motion.h1
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.3 }}
            className="text-7xl md:text-9xl lg:text-[10rem] font-display text-primary mb-6 drop-shadow-2xl pt-16 md:pt-20"
          >
            Mix Club
          </motion.h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6 }}
        >
          <p className="text-lg md:text-2xl text-foreground/80 max-w-2xl mx-auto mb-10 font-light">
            A melhor boate de swing e balada liberal de Aparecida de Goiânia.<br />
            Explore suas fantasias em um ambiente premium.
          </p>

          <Button
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg px-10 py-7 uppercase tracking-wider shadow-[0_0_20px_rgba(203,165,78,0.3)] hover:shadow-[0_0_30px_rgba(203,165,78,0.5)] transition-all duration-300 rounded-none border border-primary/50"
            data-testid="button-hero-cta"
            onClick={() => {
              const wa = `https://wa.me/5562991597134?text=${encodeURIComponent("Olá! Gostaria de fazer uma reserva.")}`;
              window.open(wa, "_blank");
            }}
          >
            Faça sua Reserva
          </Button>
        </motion.div>

        {nextPost && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-16"
          >
            <div className="inline-block border border-primary/20 bg-background/60 backdrop-blur-md px-8 py-5">
              <p className="text-primary/60 text-xs uppercase tracking-[0.3em] mb-1">Próxima Festa</p>
              <p className="font-display text-2xl text-primary mb-2">{nextPost.title}</p>
              <div className="flex items-center justify-center gap-3 text-foreground/50 text-xs uppercase tracking-widest">
                <Calendar size={12} className="text-primary/60" />
                <span>{formatEventDate(nextPost.eventDate!)}</span>
              </div>
              <p className="text-foreground/40 text-xs mt-2 uppercase tracking-widest">
                Ver contagem regressiva na aba Festas
              </p>
            </div>
          </motion.div>
        )}
      </div>

      <motion.div
        className="absolute bottom-10 left-1/2 -translate-x-1/2"
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
      >
        <div className="w-0.5 h-16 bg-gradient-to-b from-primary/50 to-transparent" />
      </motion.div>
    </section>
  );
}
