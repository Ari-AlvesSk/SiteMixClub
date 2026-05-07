import { motion } from "framer-motion";
import { useListGalleryImages } from "@workspace/api-client-react";
import { ImageOff } from "lucide-react";
import img1 from "@/assets/images/gallery-1.png";
import img2 from "@/assets/images/gallery-2.png";
import img3 from "@/assets/images/gallery-3.png";
import img4 from "@/assets/images/gallery-4.png";
import img5 from "@/assets/images/gallery-5.png";
import img6 from "@/assets/images/gallery-6.png";
import img7 from "@/assets/images/gallery-7.png";
import img8 from "@/assets/images/gallery-8.png";

const fallbackImages = [img1, img2, img3, img4, img5, img6, img7, img8];

export default function Gallery() {
  const { data: apiImages, isLoading } = useListGalleryImages();

  const images: { src: string; alt: string }[] =
    Array.isArray(apiImages) && apiImages.length > 0
      ? apiImages.map((img, i) => ({ src: img.imageUrl, alt: `Foto ${i + 1} da Mix Club` }))
      : fallbackImages.map((src, i) => ({ src, alt: `Foto ${i + 1} da Mix Club` }));

  return (
    <section id="fotos" className="py-24 bg-card">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-medium mb-3">Nossa Casa</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground mb-4">Galeria de Fotos</h2>
          <div className="w-16 h-px bg-primary mx-auto" />
        </motion.div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-square bg-muted animate-pulse" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 border border-primary/30 flex items-center justify-center mx-auto mb-4">
              <ImageOff className="text-primary/50" size={28} />
            </div>
            <p className="text-foreground/40 uppercase tracking-widest text-sm">Fotos em breve</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {images.map((img, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: i * 0.07 }}
                viewport={{ once: true }}
                data-testid={`img-gallery-${i}`}
                className="relative overflow-hidden aspect-square group cursor-pointer"
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-background/0 group-hover:bg-background/40 transition-all duration-300" />
                <div className="absolute inset-0 border border-primary/0 group-hover:border-primary/60 transition-all duration-300" />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
