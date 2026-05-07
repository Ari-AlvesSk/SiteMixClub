import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/images/hero.png";

export default function Hero() {
  return (
    <section id="inicio" className="relative h-[100dvh] flex items-center justify-center overflow-hidden bg-background">
      {/* Background Image with Overlay */}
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
            A melhor boate de swing e balada liberal de São Paulo.<br/>
            Explore suas fantasias em um ambiente premium.
          </p>
          
          <Button 
            size="lg" 
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg px-10 py-7 uppercase tracking-wider shadow-[0_0_20px_rgba(203,165,78,0.3)] hover:shadow-[0_0_30px_rgba(203,165,78,0.5)] transition-all duration-300 rounded-none border border-primary/50"
            data-testid="button-hero-cta"
          >
            Faça sua Reserva
          </Button>
        </motion.div>
      </div>

      {/* Scroll indicator */}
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
