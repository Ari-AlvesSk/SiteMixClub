import { useState, useEffect } from "react";
import { Link } from "wouter";
import { format, differenceInSeconds } from "date-fns";
import { useGetEventConfig, useListPosts, useListTickets } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Instagram, MapPin, Calendar, Clock, ArrowRight, Ticket as TicketIcon } from "lucide-react";
// Assumes video exists from previous step
import heroVideo from "@/assets/hero-bg.mp4";

function Countdown({ eventDate }: { eventDate: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const target = new Date(eventDate);
      const diff = differenceInSeconds(target, now);

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setTimeLeft({
        days: Math.floor(diff / (3600 * 24)),
        hours: Math.floor((diff % (3600 * 24)) / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60,
      });
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [eventDate]);

  if (!timeLeft) return <div className="text-primary neon-text text-2xl animate-pulse">Carregando...</div>;

  return (
    <div className="flex gap-4 md:gap-8 justify-center text-center">
      {Object.entries(timeLeft).map(([unit, value]) => (
        <div key={unit} className="flex flex-col items-center">
          <div className="text-4xl md:text-7xl font-bold text-primary neon-text font-mono tracking-tighter w-16 md:w-32">
            {value.toString().padStart(2, "0")}
          </div>
          <div className="text-xs md:text-sm uppercase tracking-widest text-muted-foreground mt-2 font-sans font-semibold">
            {unit === 'days' ? 'Dias' : unit === 'hours' ? 'Horas' : unit === 'minutes' ? 'Min' : 'Seg'}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { data: eventConfig, isLoading: loadingConfig } = useGetEventConfig();
  const { data: posts, isLoading: loadingPosts } = useListPosts();
  const { data: tickets, isLoading: loadingTickets } = useListTickets();

  const handleTicketClick = (ticketName: string, price: number) => {
    const formattedPrice = price.toFixed(2).replace('.', ',');
    const text = `Olá! Quero comprar um ingresso ${ticketName} por R$ ${formattedPrice}`;
    window.open(`https://wa.me/5562991597134?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-primary selection:text-primary-foreground">
      {/* Hero Section */}
      <section className="relative min-h-[100dvh] flex flex-col items-center justify-center p-6 text-center overflow-hidden">
        {/* Video Background */}
        <div className="absolute inset-0 z-0">
          <video 
            autoPlay 
            muted 
            loop 
            playsInline 
            className="w-full h-full object-cover opacity-40 mix-blend-screen"
            src={heroVideo}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/20 to-background z-10" />
        </div>

        <div className="relative z-20 flex flex-col items-center max-w-5xl mx-auto w-full animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium uppercase tracking-wider backdrop-blur-sm neon-box">
            <MapPin className="w-4 h-4" />
            Goiânia, GO
          </div>
          
          <h1 className="text-6xl md:text-9xl font-black tracking-tighter uppercase mb-6 text-transparent bg-clip-text bg-gradient-to-br from-white to-white/50 drop-shadow-[0_0_30px_rgba(255,255,255,0.3)]">
            Mix Club
          </h1>
          
          <p className="text-xl md:text-3xl text-muted-foreground font-light mb-16 max-w-2xl text-balance">
            A experiência definitiva da noite goiana. Sinta a energia.
          </p>

          <div className="w-full p-8 md:p-12 rounded-3xl bg-black/40 backdrop-blur-md border border-white/5 shadow-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-secondary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            
            {loadingConfig ? (
               <div className="h-32 flex items-center justify-center text-primary neon-text animate-pulse text-2xl font-bold uppercase tracking-widest">
                 Sincronizando...
               </div>
            ) : eventConfig?.eventDate ? (
              <div className="relative z-10">
                <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-8 text-white/80">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-secondary" />
                    <span className="font-medium text-lg">{eventConfig.eventName || "Próxima Festa"}</span>
                  </div>
                  <div className="hidden md:block w-1.5 h-1.5 rounded-full bg-primary/50" />
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-secondary" />
                    <span className="font-medium">{eventConfig.eventLocation || "Mix Club"}</span>
                  </div>
                </div>
                <Countdown eventDate={eventConfig.eventDate} />
              </div>
            ) : (
              <div className="relative z-10 text-center py-8">
                <div className="text-5xl md:text-7xl font-black text-primary neon-text uppercase tracking-widest animate-pulse">
                  Em breve
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Posts Section */}
      <section className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex items-end justify-between mb-16">
            <div>
              <h2 className="text-4xl md:text-6xl font-black uppercase tracking-tight text-white mb-4">
                Feed
              </h2>
              <div className="w-24 h-1 bg-gradient-to-r from-primary to-secondary rounded-full" />
            </div>
            <a href="#" className="hidden md:flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors uppercase text-sm font-bold tracking-widest group">
              <Instagram className="w-5 h-5" />
              Siga no Instagram
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          {loadingPosts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="aspect-[4/5] rounded-2xl bg-muted/20 animate-pulse" />
              ))}
            </div>
          ) : posts && posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {posts.map((post) => (
                <div key={post.id} className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-card border border-white/5 hover:border-primary/50 transition-colors duration-500">
                  {post.imageUrl ? (
                    <img 
                      src={post.imageUrl} 
                      alt={post.title} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 group-hover:opacity-40" 
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-muted/50 to-muted flex items-center justify-center group-hover:opacity-40 transition-opacity duration-700">
                      <div className="text-muted-foreground uppercase font-bold tracking-widest">Sem Imagem</div>
                    </div>
                  )}
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-80" />
                  
                  <div className="absolute inset-0 p-8 flex flex-col justify-end translate-y-8 group-hover:translate-y-0 transition-transform duration-500 ease-out">
                    {post.eventDate && (
                      <div className="flex items-center gap-2 text-secondary font-mono text-sm mb-3 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(post.eventDate), "dd/MM/yyyy HH:mm")}
                      </div>
                    )}
                    <h3 className="text-2xl font-bold text-white mb-2 leading-tight">
                      {post.title}
                    </h3>
                    <p className="text-muted-foreground line-clamp-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-200">
                      {post.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-32 border border-white/5 rounded-3xl bg-white/5 backdrop-blur-sm">
              <Instagram className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground text-lg uppercase tracking-widest">Nenhuma publicação ainda.</p>
            </div>
          )}
        </div>
      </section>

      {/* Tickets Section */}
      <section className="py-32 px-6 bg-black relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-7xl font-black uppercase tracking-tight text-white mb-6">
              Ingressos
            </h2>
            <p className="text-xl text-muted-foreground font-light max-w-2xl mx-auto">
              Garanta seu lugar na pista mais disputada da cidade. Lotes limitados.
            </p>
          </div>

          {loadingTickets ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-[400px] rounded-3xl bg-muted/20 animate-pulse" />
              ))}
            </div>
          ) : tickets && tickets.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
              {tickets.map((ticket, i) => (
                <div 
                  key={ticket.id} 
                  className={`
                    relative p-1 rounded-3xl overflow-hidden group transition-transform duration-500 hover:-translate-y-4
                    ${i === 1 ? 'md:scale-110 z-10' : 'z-0'}
                  `}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/50 to-secondary/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <Card className="relative h-full bg-card/90 backdrop-blur-xl border-white/10 overflow-hidden rounded-[1.4rem]">
                    <div className="absolute top-0 right-0 p-6 opacity-10">
                      <TicketIcon className="w-24 h-24 text-white" />
                    </div>
                    
                    <CardHeader className="pb-8 pt-10">
                      <CardTitle className="text-3xl font-black uppercase tracking-tight mb-2">
                        {ticket.name}
                      </CardTitle>
                      <div className="text-5xl font-black text-white flex items-start gap-2">
                        <span className="text-xl text-primary mt-2">R$</span>
                        {ticket.price.toFixed(2).replace('.', ',')}
                      </div>
                    </CardHeader>
                    
                    <CardContent className="pb-10">
                      <p className="text-muted-foreground leading-relaxed">
                        {ticket.description}
                      </p>
                    </CardContent>
                    
                    <CardFooter>
                      <Button 
                        size="lg" 
                        className="w-full text-lg font-bold uppercase tracking-widest h-14 bg-white text-black hover:bg-primary hover:text-white transition-colors duration-300"
                        onClick={() => handleTicketClick(ticket.name, ticket.price)}
                      >
                        Comprar Agora
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-muted-foreground text-lg uppercase tracking-widest">Nenhum ingresso disponível no momento.</p>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-background py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-2xl font-black tracking-tighter uppercase text-white">
            Mix Club
          </div>
          <div className="text-sm text-muted-foreground flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            Goiânia, GO, Brasil
          </div>
          <div className="flex items-center gap-6 text-sm font-bold tracking-widest uppercase text-muted-foreground">
            <Link href="/admin" className="hover:text-primary transition-colors">Admin</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
