import { motion } from "framer-motion";
import { useListPosts } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, ImageOff } from "lucide-react";

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function formatCreatedAt(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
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

        {!posts.isLoading && (!posts.data || posts.data.length === 0) && (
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

        {!posts.isLoading && posts.data && posts.data.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {posts.data.map((post, i) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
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
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
