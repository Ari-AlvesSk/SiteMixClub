import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, useMotionValue, useSpring, useTransform, useScroll } from "framer-motion";
import { Ticket, Calendar, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useListPosts } from "@workspace/api-client-react";
import heroImg from "@/assets/images/hero.jpg";
import { LogoMark } from "@/components/brand/Logo";
import { GoldParticles, Magnetic } from "@/components/fx/Effects";
import { whatsappLink } from "@/lib/api";

function useCountdown(target: string | null | undefined) {
  const [left, setLeft] = useState<{ d: number; h: number; m: number; s: number } | null>(null);
  useEffect(() => {
    if (!target) {
      setLeft(null);
      return;
    }
    const calc = () => {
      const diff = Math.floor((new Date(target).getTime() - Date.now()) / 1000);
      if (diff <= 0) return setLeft(null);
      setLeft({ d: Math.floor(diff / 86400), h: Math.floor((diff % 86400) / 3600), m: Math.floor((diff % 3600) / 60), s: diff % 60 });
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [target]);
  return left;
}

const TITLE = "Mix Club";

export default function Hero() {
  const { data: postsData } = useListPosts();
  const posts = Array.isArray(postsData) ? postsData : [];
  const nextPost = posts
    .filter((p) => p.eventDate && new Date(p.eventDate).getTime() > Date.now())
    .sort((a, b) => new Date(a.eventDate!).getTime() - new Date(b.eventDate!).getTime())[0];
  const countdown = useCountdown(nextPost?.eventDate);

  // Parallax com o mouse
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const bgX = useTransform(sx, (v) => v * -25);
  const bgY = useTransform(sy, (v) => v * -25);
  const logoX = useTransform(sx, (v) => v * 18);
  const logoY = useTransform(sy, (v) => v * 18);

  // Saída com a rolagem
  const { scrollY } = useScroll();
  const fade = useTransform(scrollY, [0, 500], [1, 0]);
  const lift = useTransform(scrollY, [0, 500], [0, -120]);
  const zoom = useTransform(scrollY, [0, 700], [1.08, 1.25]);

  return (
    <section
      id="inicio"
      className="relative h-[100svh] min-h-[640px] short:min-h-[580px]! flex items-center justify-center overflow-hidden bg-[#0b0b0b]"
      onPointerMove={(e) => {
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <motion.div className="absolute -inset-10 z-0" style={{ x: bgX, y: bgY, scale: zoom }}>
        <div className="absolute inset-0 bg-cover bg-center opacity-45" style={{ backgroundImage: `url(${heroImg})` }} />
      </motion.div>
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(11,11,11,0.35)_0%,rgba(11,11,11,0.85)_60%,#0b0b0b_100%)]" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_80%,rgba(90,15,28,0.35),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(203,165,78,0.12),transparent_40%)]" />
      <GoldParticles className="z-[1]" />

      <motion.div style={{ opacity: fade, y: lift }} className="relative z-10 container mx-auto px-4 text-center pt-16 short:pt-14!">
        <motion.div style={{ x: logoX, y: logoY }} className="flex justify-center mb-6 short:mb-2!">
          <div className="relative">
            <div className="absolute inset-0 blur-3xl bg-primary/25 rounded-full scale-75" />
            <LogoMark size={120} animated className="relative drop-shadow-[0_0_30px_rgba(203,165,78,0.35)] short:w-[84px] short:h-[84px]" />
          </div>
        </motion.div>

        <h1 className="font-display text-[5.2rem] leading-none sm:text-8xl md:text-[9rem] lg:text-[11rem] mb-4 short:text-[clamp(6rem,21vh,10rem)]! short:mb-1!" aria-label={TITLE}>
          {TITLE.split("").map((ch, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 60, rotate: -8, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, rotate: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.9, delay: 0.9 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block text-gold-gradient pb-4"
              aria-hidden
            >
              {ch === " " ? " " : ch}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.6 }}
          className="text-base md:text-xl text-foreground/75 max-w-2xl mx-auto mb-10 font-light leading-relaxed short:mb-6! short:text-lg!"
        >
          A balada liberal mais desejada de Aparecida de Goiânia.
          <br className="hidden md:block" /> Luxo, discrição e liberdade para viver suas fantasias.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.85 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Magnetic>
            <Link
              href="/ingressos"
              data-testid="button-hero-cta"
              className="group relative inline-flex items-center gap-3 bg-gold-gradient text-black font-bold uppercase tracking-[0.25em] text-xs md:text-sm px-9 py-5 shadow-[0_0_40px_rgba(203,165,78,0.35)] overflow-hidden"
            >
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
              <Ticket size={18} className="relative" />
              <span className="relative">Comprar ingresso</span>
            </Link>
          </Magnetic>
          <Magnetic strength={0.25}>
            <a
              href={whatsappLink("Olá! Gostaria de fazer uma reserva na Mix Club.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 border border-primary/40 text-primary hover:bg-primary/10 uppercase tracking-[0.25em] text-xs md:text-sm px-8 py-5 backdrop-blur-sm transition-colors"
            >
              <FaWhatsapp size={18} /> Reservar
            </a>
          </Magnetic>
        </motion.div>

        {nextPost && (
          <motion.a
            href="#festas"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 2.2 }}
            className="mt-12 short:mt-5! short:py-2.5! inline-flex flex-col md:flex-row items-center gap-4 md:gap-8 border border-primary/25 bg-black/40 backdrop-blur-md px-7 py-4 hover:border-primary/60 transition-colors"
          >
            <div className="text-left">
              <p className="text-primary/70 text-[10px] uppercase tracking-[0.4em]">Próxima festa</p>
              <p className="font-display text-2xl text-foreground">{nextPost.title}</p>
            </div>
            {countdown && (
              <div className="flex gap-4">
                {(
                  [
                    ["d", "dias"],
                    ["h", "horas"],
                    ["m", "min"],
                    ["s", "seg"],
                  ] as const
                ).map(([k, label]) => (
                  <div key={k} className="text-center min-w-[2.6rem]">
                    <div className="font-display text-3xl text-primary tabular-nums leading-none">
                      {String(countdown[k]).padStart(2, "0")}
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.25em] text-foreground/40 mt-1">{label}</div>
                  </div>
                ))}
              </div>
            )}
          </motion.a>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.6 }}
        className="absolute bottom-6 left-0 right-0 z-10 hidden md:flex items-center justify-between container mx-auto px-6 text-[10px] uppercase tracking-[0.35em] text-foreground/35"
      >
        <span className="flex items-center gap-2"><MapPin size={12} className="text-primary/60" /> Aparecida de Goiânia — GO</span>
        <a href="#sobre" className="short:hidden! flex flex-col items-center gap-2 hover:text-primary transition-colors">
          Role
          <motion.span animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} className="block w-px h-10 bg-gradient-to-b from-primary to-transparent" />
        </a>
        <span className="flex items-center gap-2"><Calendar size={12} className="text-primary/60" /> Sex & Sáb — 22h às 04h</span>
      </motion.div>
    </section>
  );
}
