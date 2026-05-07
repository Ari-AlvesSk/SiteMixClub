import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useGetEventConfig } from "@workspace/api-client-react";
import { MapPin, Calendar } from "lucide-react";
import heroImg from "@/assets/images/hero.png";

function useCountdown(eventDate: string | null | undefined) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    if (!eventDate) { setTimeLeft(null); return; }

    const calc = () => {
      const diff = Math.floor((new Date(eventDate).getTime() - Date.now()) / 1000);
      if (diff <= 0) { setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 }); return; }
      setTimeLeft({
        days: Math.floor(diff / 86400),
        hours: Math.floor((diff % 86400) / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60,
      });
    };

    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [eventDate]);

  return timeLeft;
}

const LABELS: Record<string, string> = { days: "Dias", hours: "Horas", minutes: "Min", seconds: "Seg" };

export default function Hero() {
  const { data: config } = useGetEventConfig();
  const timeLeft = useCountdown(config?.eventDate);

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
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          <h2 className="text-primary text-sm md:text-base uppercase tracking-[0.3em] font-medium mb-4">
            Luxo, Discrição & Ousadia
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.4 }}
        >
          <h1 className="text-7xl md:text-9xl lg:text-[10rem] font-display text-primary mb-6 drop-shadow-2xl">
            Mix
          </h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6 }}
        >
          <p className="text-lg md:text-2xl text-foreground/80 max-w-2xl mx-auto mb-10 font-light">
            A melhor boate de swing e balada liberal de São Paulo.<br />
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

        {/* Countdown Timer */}
        {config?.eventDate && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-16"
          >
            <div className="inline-block border border-primary/20 bg-background/60 backdrop-blur-md px-8 py-6">
              <div className="flex items-center justify-center gap-2 mb-5 text-primary/70 text-xs uppercase tracking-[0.3em]">
                <Calendar size={12} />
                <span>{config.eventName || "Próxima Festa"}</span>
                {config.eventLocation && (
                  <>
                    <span className="text-primary/30">·</span>
                    <MapPin size={12} />
                    <span>{config.eventLocation}</span>
                  </>
                )}
              </div>

              {timeLeft && (
                <div className="flex gap-6 md:gap-10 justify-center text-center">
                  {Object.entries(timeLeft).map(([unit, value]) => (
                    <div key={unit} className="flex flex-col items-center">
                      <span className="font-display text-4xl md:text-6xl text-primary drop-shadow-[0_0_15px_rgba(203,165,78,0.5)]">
                        {String(value).padStart(2, "0")}
                      </span>
                      <span className="text-foreground/40 text-xs uppercase tracking-widest mt-2">
                        {LABELS[unit]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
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
