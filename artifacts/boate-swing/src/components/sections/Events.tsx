import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useListPosts } from "@workspace/api-client-react";
import { CalendarDays, Clock, Ticket } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { SectionTitle, TiltCard } from "@/components/fx/Effects";

function useCountdown(eventDate: string | null | undefined) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
  useEffect(() => {
    if (!eventDate) {
      setTimeLeft(null);
      return;
    }
    const calc = () => {
      const diff = Math.floor((new Date(eventDate).getTime() - Date.now()) / 1000);
      if (diff <= 0) return setTimeLeft(null);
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

function EventCard({ post, index }: { post: any; index: number }) {
  const timeLeft = useCountdown(post.eventDate);
  const d = post.eventDate ? new Date(post.eventDate) : null;
  const isPast = d ? d.getTime() < Date.now() - 12 * 3600_000 : false;

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true }}
      data-testid={`card-event-${post.id}`}
      className={isPast ? "opacity-60" : ""}
    >
      <TiltCard className="group bg-[#0b0b0b] border border-white/10 hover:border-primary/50 transition-colors overflow-hidden h-full flex flex-col" max={5}>
        <div className="relative overflow-hidden h-60">
          {post.imageUrl ? (
            <img
              src={post.imageUrl}
              alt={post.title}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-[1.2s] group-hover:scale-110"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(circle_at_center,rgba(203,165,78,0.15),#0b0b0b_70%)] flex items-center justify-center">
              <LogoMark size={90} className="opacity-60" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-transparent to-transparent" />
          {d && (
            <div className="absolute top-4 left-4 bg-[#0b0b0b]/90 border border-primary/50 text-center px-3 py-2 min-w-[64px]">
              <div className="font-display text-3xl text-primary leading-none">{d.getDate()}</div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-foreground/70 mt-1">
                {d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}
              </div>
            </div>
          )}
          {isPast && (
            <span className="absolute top-4 right-4 text-[10px] uppercase tracking-widest bg-black/80 border border-white/20 px-2 py-1 text-foreground/60">
              Encerrado
            </span>
          )}
        </div>

        <div className="p-7 flex-1 flex flex-col">
          {d && (
            <p className="text-primary text-[11px] uppercase tracking-[0.3em] mb-3 flex items-center gap-2">
              <CalendarDays size={12} />
              {d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}
              {" · "}
              {d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
          <h3 className="font-display text-3xl text-foreground mb-3 group-hover:text-primary transition-colors">{post.title}</h3>
          <p className="text-foreground/55 text-sm leading-relaxed mb-6 flex-1 whitespace-pre-line">{post.description}</p>

          {timeLeft && (
            <div className="border-t border-white/10 pt-5 mb-6">
              <div className="flex items-center gap-2 text-primary/60 text-[10px] uppercase tracking-[0.3em] mb-3">
                <Clock size={11} /> Contagem regressiva
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {Object.entries(timeLeft).map(([unit, value]) => (
                  <div key={unit} className="border border-white/10 py-2">
                    <div className="font-display text-2xl text-primary tabular-nums">{String(value).padStart(2, "0")}</div>
                    <div className="text-foreground/40 text-[9px] uppercase tracking-widest">{LABELS[unit]}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isPast && (
            <Link
              href="/ingressos"
              className="inline-flex items-center justify-center gap-2 border border-primary/50 text-primary hover:bg-primary hover:text-black uppercase tracking-[0.25em] text-[11px] font-bold py-3.5 transition-colors"
            >
              <Ticket size={14} /> Garantir ingresso
            </Link>
          )}
        </div>
      </TiltCard>
    </motion.article>
  );
}

export default function Events() {
  const posts = useListPosts();
  const list = Array.isArray(posts.data)
    ? [...posts.data].sort((a, b) => {
        const ta = a.eventDate ? new Date(a.eventDate).getTime() : 0;
        const tb = b.eventDate ? new Date(b.eventDate).getTime() : 0;
        const now = Date.now();
        const fa = ta >= now - 12 * 3600_000;
        const fb = tb >= now - 12 * 3600_000;
        if (fa !== fb) return fa ? -1 : 1; // próximas primeiro
        return fa ? ta - tb : tb - ta;
      })
    : [];

  return (
    <section id="festas" className="py-24 md:py-36 bg-[#0b0b0b]">
      <div className="container mx-auto px-4 md:px-6">
        <SectionTitle kicker="Agenda" title="Festas">
          Noites temáticas e edições especiais. Garanta seu ingresso com antecedência.
        </SectionTitle>

        {posts.isLoading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[460px] bg-white/[0.03] border border-white/10 animate-pulse" />
            ))}
          </div>
        )}

        {!posts.isLoading && list.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 border border-white/10 max-w-xl mx-auto">
            <LogoMark size={64} className="mx-auto mb-5 opacity-50" />
            <p className="text-foreground/45 uppercase tracking-[0.3em] text-xs">Novas festas em breve</p>
          </motion.div>
        )}

        {list.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {list.map((post, i) => (
              <EventCard key={post.id} post={post} index={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
