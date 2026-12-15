import { motion } from "framer-motion";
import { ShieldCheck, Wine, Music2, Lock } from "lucide-react";
import { CountUp, Marquee, TiltCard } from "@/components/fx/Effects";
import camarotes from "@/assets/images/camarotes.jpg";
import bar from "@/assets/images/bar.jpg";

const pillars = [
  { icon: ShieldCheck, title: "Segurança", text: "Equipe treinada e controle rigoroso de acesso." },
  { icon: Lock, title: "Discrição", text: "Fotos e gravações proibidas lá dentro." },
  { icon: Wine, title: "Bar premium", text: "Drinks autorais e serviço à altura da noite." },
  { icon: Music2, title: "Pista", text: "Som selecionado do aquecimento ao fim da festa." },
];

export default function About() {
  return (
    <section id="sobre" className="relative bg-[#0b0b0b] overflow-hidden">
      <div className="border-y border-primary/15 bg-[#0f0f0f] py-5 text-[11px] md:text-xs uppercase tracking-[0.5em] text-primary/70">
        <Marquee items={["Casais", "Solteiras", "Discrição", "Liberdade", "Respeito", "Open Bar", "DJ ao vivo", "Áreas reservadas"]} />
      </div>

      <div className="container mx-auto px-4 md:px-6 py-24 md:py-36">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-primary uppercase tracking-[0.45em] text-[11px] font-semibold mb-5 flex items-center gap-3">
              <span className="h-px w-8 bg-primary/50" /> A Casa
            </p>
            <h2 className="font-display text-5xl md:text-7xl text-gold-gradient leading-[1.05] mb-8 pb-2">
              Seu refúgio para noites sem limites
            </h2>
            <p className="text-foreground/70 text-lg leading-relaxed mb-6 font-light">
              A <strong className="text-primary font-semibold">Mix Club</strong> é um espaço exclusivo em Aparecida de Goiânia, pensado para
              casais e solteiros que querem explorar suas fantasias num ambiente luxuoso, intimista e absolutamente seguro.
            </p>
            <p className="text-foreground/55 leading-relaxed mb-10 font-light">
              Decoração marcante, iluminação dramática e um bar de primeira. Aqui o respeito vem antes de tudo: ninguém é obrigado a nada,
              e cada noite é do jeito que você quiser.
            </p>

            <div className="grid grid-cols-3 gap-4 border-t border-primary/15 pt-8">
              <div>
                <div className="font-display text-4xl md:text-5xl text-primary"><CountUp to={18} suffix="+" /></div>
                <div className="text-[10px] uppercase tracking-[0.3em] text-foreground/40 mt-2">Somente adultos</div>
              </div>
              <div>
                <div className="font-display text-4xl md:text-5xl text-primary"><CountUp to={6} suffix="h" /></div>
                <div className="text-[10px] uppercase tracking-[0.3em] text-foreground/40 mt-2">De festa por noite</div>
              </div>
              <div>
                <div className="font-display text-4xl md:text-5xl text-primary"><CountUp to={100} suffix="%" /></div>
                <div className="text-[10px] uppercase tracking-[0.3em] text-foreground/40 mt-2">Discrição</div>
              </div>
            </div>
          </motion.div>

          <div className="relative h-[520px] md:h-[620px]">
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 1 }}
              className="absolute top-0 right-0 w-[78%] h-[72%]"
            >
              <TiltCard className="w-full h-full border border-primary/30 overflow-hidden" max={6}>
                <img src={camarotes} alt="Camarotes da Mix Club com a logo em neon" className="w-full h-full object-cover scale-105" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              </TiltCard>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 80 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.2 }}
              className="absolute bottom-0 left-0 w-[58%] h-[52%]"
            >
              <TiltCard className="w-full h-full border border-primary/40 overflow-hidden shadow-2xl shadow-black" max={8}>
                <img src={bar} alt="Prateleiras iluminadas do bar da Mix Club" className="w-full h-full object-cover" loading="lazy" />
              </TiltCard>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="absolute bottom-[8%] right-[4%] bg-[#0b0b0b]/90 backdrop-blur border border-primary/40 p-6 max-w-[240px]"
            >
              <p className="text-[10px] uppercase tracking-[0.35em] text-primary mb-2">Funcionamento</p>
              <p className="font-display text-2xl text-foreground">Sex & Sáb</p>
              <p className="text-foreground/60 text-sm">das 22h às 04h</p>
              <p className="text-foreground/40 text-xs mt-3 leading-relaxed">R. Goiás, Qd 32 - Lt 15 — Nossa Sra. de Lourdes</p>
            </motion.div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-primary/15 border border-primary/15 mt-24">
          {pillars.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="group bg-[#0b0b0b] p-8 hover:bg-[#121212] transition-colors"
            >
              <div className="w-12 h-12 border border-primary/30 flex items-center justify-center mb-6 group-hover:bg-primary group-hover:border-primary transition-all duration-500">
                <p.icon size={20} className="text-primary group-hover:text-black transition-colors" />
              </div>
              <h3 className="font-display text-2xl text-foreground mb-2">{p.title}</h3>
              <p className="text-foreground/50 text-sm leading-relaxed">{p.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
