import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useListPosts } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, ImageOff, Clock } from "lucide-react";

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function formatCreatedAt(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

const LABELS: Record<string, string> = { days: "Dias", hours: "Horas", minutes: "Min", seconds: "Seg" };

function useCountdown(eventDate: string | null | undefined) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    if (!eventDate) { setTimeLeft(null); return; }

    const calc = () => {
      const diff = Math.floor((new Date(eventDate).getTime() - Date.now()) / 1000);
      if (diff <= 0) { setTimeLeft(null); return; }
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

function EventCard({ post, index }: { post: any; index: number }) {
  const timeLeft = useCountdown(post.eventDate);

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.1 }}
      viewport={{ once: true }}
      data-testid={`card-event-${post.id}`}
      className="bg-card border border-border hover:border-primary/50 transition-colors duration-300 overflow-hidden group"
    >
      {post.imageUrl ? (
        <div className="overflow-hidden h-52">
          <img
            src={post.imageUrl}
            alt={post.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </div>
      ) : (
        <div className="h-52 bg-muted flex items-center justify-center border-b border-border">
          <ImageOff className="text-primary/30" size={40} />
        </div>
      )}

      <div className="p-6">
        {post.eventDate && (
          <p className="text-primary text-xs uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <CalendarDays size={12} />
            {formatDate(post.eventDate)}
          </p>
        )}
        <h3 className="font-display text-2xl text-foreground mb-3 group-hover:text-primary transition-colors">
          {post.title}
        </h3>
        <p className="text-foreground/60 text-sm leading-relaxed mb-4">{post.description}</p>
        <p className="text-foreground/30 text-xs">Publicado em {formatCreatedAt(post.createdAt)}</p>

        {timeLeft && (
          <div className="mt-5 pt-5 border-t border-border/50">
            <div className="flex items-center gap-1.5 text-primary/60 text-xs uppercase tracking-widest mb-3">
              <Clock size={11} />
              <span>Contagem Regressiva</span>
            </div>
            <div className="flex gap-4 text-center">
              {Object.entries(timeLeft).map(([unit, value]) => (
                <div key={unit} className="flex flex-col items-center">
                  <span className="font-display text-2xl text-primary drop-shadow-[0_0_10px_rgba(203,165,78,0.4)]">
                    {String(value).padStart(2, "0")}
                  </span>
                  <span className="text-foreground/40 text-[10px] uppercase tracking-widest mt-0.5">
                    {LABELS[unit]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.article>
  );
}

export default function Events() {
  const posts = useListPosts();

  return (
    <section id="festas" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">Eventos Especiais</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">Festas</h2>
          <div className="w-16 h-px bg-primary mx-auto mb-6" />
          <p className="text-foreground/60 max-w-xl mx-auto text-sm">
            Nossos eventos temáticos especiais. Reserve sua entrada com antecedência.
          </p>
        </motion.div>

        {posts.isLoading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border border-border p-0 overflow-hidden">
                <Skeleton className="w-full h-52" />
                <div className="p-6 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!posts.isLoading && (!Array.isArray(posts.data) || posts.data.length === 0) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="w-16 h-16 border border-primary/30 flex items-center justify-center mx-auto mb-4">
              <CalendarDays className="text-primary/50" size={28} />
            </div>
            <p className="text-foreground/40 uppercase tracking-widest text-sm">Novos eventos em breve</p>
          </motion.div>
        )}

        {!posts.isLoading && Array.isArray(posts.data) && posts.data.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {posts.data.map((post, i) => (
              <EventCard key={post.id} post={post} index={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
