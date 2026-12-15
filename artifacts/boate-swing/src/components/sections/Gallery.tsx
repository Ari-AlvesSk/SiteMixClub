import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useListGalleryImages } from "@workspace/api-client-react";
import { ChevronLeft, ChevronRight, X, Expand } from "lucide-react";
import { SectionTitle } from "@/components/fx/Effects";
import pista from "@/assets/images/pista.jpg";
import bar from "@/assets/images/bar.jpg";
import camarotes from "@/assets/images/camarotes.jpg";
import luzes from "@/assets/images/luzes.jpg";
import baldeNeon from "@/assets/images/balde-neon.jpg";
import camaroteNeon from "@/assets/images/camarote-neon.jpg";
import palco from "@/assets/images/palco.jpg";
import mesas from "@/assets/images/mesas.jpg";
import camarote from "@/assets/images/camarote.jpg";

/** Fotos reais da casa. Aparecem enquanto nenhuma foto for enviada pelo painel (aba Fotos). */
const housePhotos = [
  { src: pista, alt: "Pista da Mix Club iluminada de azul" },
  { src: bar, alt: "Prateleiras iluminadas do bar" },
  { src: camarotes, alt: "Camarotes com a logo em neon" },
  { src: luzes, alt: "Feixes de luz sobre a pista" },
  { src: baldeNeon, alt: "Balde de cervejas com a logo em neon ao fundo" },
  { src: camaroteNeon, alt: "Camarote com iluminação vermelha e a logo em neon" },
  { src: palco, alt: "Palco com pole dance" },
  { src: mesas, alt: "Mesas altas sob luz roxa" },
  { src: camarote, alt: "Camarote ao lado da pista" },
];
// Mosaico que fecha certinho com 9 fotos: 3 linhas de 4 colunas no computador e 5 linhas de 2 no celular
const spans = ["col-span-2 row-span-2", "row-span-2", "row-span-2", "row-span-2", "row-span-2", "row-span-2 md:col-span-2", "row-span-2 md:col-span-2", "row-span-2", "row-span-2"];

export default function Gallery() {
  const { data: apiImages, isLoading } = useListGalleryImages();
  const [open, setOpen] = useState<number | null>(null);

  const images: { src: string; alt: string }[] =
    Array.isArray(apiImages) && apiImages.length > 0
      ? apiImages.map((img, i) => ({ src: img.imageUrl, alt: `Foto ${i + 1} da Mix Club` }))
      : housePhotos;

  const go = useCallback(
    (dir: 1 | -1) => setOpen((o) => (o === null ? o : (o + dir + images.length) % images.length)),
    [images.length]
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  return (
    <section id="fotos" className="py-24 md:py-36 bg-[#0b0b0b]">
      <div className="container mx-auto px-4 md:px-6">
        <SectionTitle kicker="Nossa casa" title="Galeria" />

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[160px] md:auto-rows-[220px] gap-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className={`bg-white/5 animate-pulse ${spans[i % spans.length]}`} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[160px] md:auto-rows-[220px] gap-3 [grid-auto-flow:dense]">
            {images.map((img, i) => (
              <motion.button
                key={img.src + i}
                type="button"
                initial={{ opacity: 0, y: 30, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: (i % 4) * 0.08 }}
                onClick={() => setOpen(i)}
                data-testid={`img-gallery-${i}`}
                className={`relative overflow-hidden group ${spans[i % spans.length]}`}
                aria-label={`Ampliar ${img.alt}`}
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity" />
                <div className="absolute inset-0 border border-primary/0 group-hover:border-primary/70 transition-colors duration-500" />
                <span className="absolute bottom-3 right-3 w-9 h-9 flex items-center justify-center bg-black/60 border border-primary/40 text-primary opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all">
                  <Expand size={14} />
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-sm flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            role="dialog"
            aria-modal="true"
          >
            <button className="absolute top-5 right-5 p-3 text-foreground/70 hover:text-primary" aria-label="Fechar">
              <X size={28} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); go(-1); }}
              className="absolute left-3 md:left-8 p-3 border border-primary/30 text-primary hover:bg-primary/10"
              aria-label="Anterior"
            >
              <ChevronLeft size={26} />
            </button>
            <AnimatePresence mode="wait">
              <motion.img
                key={open}
                src={images[open].src}
                alt={images[open].alt}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.35 }}
                onClick={(e) => e.stopPropagation()}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) go(1);
                  if (info.offset.x > 60) go(-1);
                }}
                className="max-h-[82vh] max-w-[88vw] object-contain border border-primary/30 shadow-[0_0_80px_rgba(203,165,78,0.12)]"
              />
            </AnimatePresence>
            <button
              onClick={(e) => { e.stopPropagation(); go(1); }}
              className="absolute right-3 md:right-8 p-3 border border-primary/30 text-primary hover:bg-primary/10"
              aria-label="Próxima"
            >
              <ChevronRight size={26} />
            </button>
            <div className="absolute bottom-6 text-[11px] uppercase tracking-[0.4em] text-foreground/50">
              {open + 1} / {images.length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
