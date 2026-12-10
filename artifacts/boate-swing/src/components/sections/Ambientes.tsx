import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SectionTitle } from "@/components/fx/Effects";
import img2 from "@/assets/images/gallery-2.jpg";
import img4 from "@/assets/images/gallery-4.jpg";
import img3 from "@/assets/images/gallery-3.jpg";
import img5 from "@/assets/images/gallery-5.jpg";

const spaces = [
  { name: "Pista", tag: "01", img: img2, text: "Luz baixa, som alto e gente bonita. Onde a noite começa a esquentar." },
  { name: "Bar", tag: "02", img: img4, text: "Drinks autorais e atendimento atento para você relaxar e se soltar." },
  { name: "Lounge VIP", tag: "03", img: img3, text: "Sofás, privacidade e um clima mais intimista para conversar e conhecer pessoas." },
  { name: "Áreas reservadas", tag: "04", img: img5, text: "Para quem deseja ir além, sempre com consentimento mútuo e total discrição." },
];

export default function Ambientes() {
  const [active, setActive] = useState(0);
  return (
    <section id="ambientes" className="relative py-24 md:py-36 bg-[#0d0d0d]">
      <div className="container mx-auto px-4 md:px-6">
        <SectionTitle kicker="Explore" title="Ambientes">
          Passe o mouse (ou toque) para conhecer cada espaço da casa.
        </SectionTitle>

        {/* Desktop: painéis que expandem */}
        <div className="hidden md:flex h-[560px] gap-3">
          {spaces.map((s, i) => {
            const isActive = active === i;
            return (
              <motion.button
                key={s.name}
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                animate={{ flex: isActive ? 4 : 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className={`relative overflow-hidden border text-left ${isActive ? "border-primary/60" : "border-white/10"}`}
                aria-expanded={isActive}
              >
                <motion.img
                  src={s.img}
                  alt={s.name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                  animate={{ scale: isActive ? 1.05 : 1.2, filter: isActive ? "grayscale(0%) brightness(0.8)" : "grayscale(70%) brightness(0.45)" }}
                  transition={{ duration: 0.9 }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                <div className="absolute top-6 left-6 font-display text-primary/80 text-xl">{s.tag}</div>
                {!isActive && (
                  <div className="absolute inset-0 flex items-end justify-center pb-10">
                    <span className="font-display text-3xl text-foreground/80 [writing-mode:vertical-rl] rotate-180">{s.name}</span>
                  </div>
                )}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                      className="absolute bottom-0 left-0 right-0 p-10"
                    >
                      <h3 className="font-display text-6xl text-gold-gradient mb-3 pb-1">{s.name}</h3>
                      <p className="text-foreground/75 max-w-md leading-relaxed">{s.text}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>

        {/* Mobile: carrossel com abas */}
        <div className="md:hidden">
          <div className="relative h-[420px] overflow-hidden border border-primary/30">
            <AnimatePresence mode="popLayout">
              <motion.div
                key={active}
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -60 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) setActive((a) => (a + 1) % spaces.length);
                  if (info.offset.x > 60) setActive((a) => (a - 1 + spaces.length) % spaces.length);
                }}
              >
                <img src={spaces[active].img} alt={spaces[active].name} className="w-full h-full object-cover brightness-75" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                <div className="absolute bottom-0 p-6">
                  <h3 className="font-display text-4xl text-gold-gradient pb-1">{spaces[active].name}</h3>
                  <p className="text-foreground/75 text-sm mt-2">{spaces[active].text}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="grid grid-cols-4 gap-2 mt-3">
            {spaces.map((s, i) => (
              <button
                key={s.name}
                onClick={() => setActive(i)}
                className={`py-3 text-[10px] uppercase tracking-widest border transition-colors ${active === i ? "border-primary text-primary bg-primary/10" : "border-white/10 text-foreground/50"}`}
              >
                {s.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
