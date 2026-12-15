import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogoMark } from "@/components/brand/Logo";

interface Props {
  onReady: () => void;
}

export default function LoadingScreen({ onReady }: Props) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Abrindo as portas...");
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const startTime = Date.now();
    const MIN_DISPLAY = 2200;

    // Animate progress bar naturally
    let prog = 0;
    const interval = setInterval(() => {
      prog += Math.random() * 3 + 1;
      if (prog > 85) prog = 85; // hold at 85 until API responds
      setProgress(Math.min(prog, 85));
    }, 80);

    // Update status messages
    const t1 = setTimeout(() => setStatus("Preparando o ambiente..."), 800);
    const t2 = setTimeout(() => setStatus("Quase lá..."), 1800);

    // Acorda a API (Render) enquanto a abertura é exibida
    const apiBase = ((import.meta.env.VITE_API_BASE_URL as string) || "").replace(/\/+$/, "");
    const apiPing = fetch(`${apiBase}/api/posts`).catch(() => {});
    // Se o servidor estiver dormindo, não prende o visitante aqui: o site abre e os dados chegam depois
    const limit = new Promise((r) => setTimeout(r, 3000));
    Promise.race([apiPing, limit]).finally(() => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, MIN_DISPLAY - elapsed);
        setTimeout(() => {
          clearInterval(interval);
          setProgress(100);
          setStatus("Bem-vindo!");
          setTimeout(() => {
            setVisible(false);
            setTimeout(onReady, 700);
          }, 400);
        }, remaining);
      });

    return () => {
      clearInterval(interval);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onReady]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0a0a0a] overflow-hidden"
        >
          {/* Ambient glow */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[#cba54e]/5 blur-[120px]" />
          </div>

          {/* Curtain lines */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.03]">
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="absolute top-0 bottom-0 w-px bg-[#cba54e]"
                style={{ left: `${(i + 1) * 5.5}%` }}
              />
            ))}
          </div>

          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="text-center mb-16"
          >
            <div className="flex justify-center mb-5">
              <LogoMark size={110} animated className="drop-shadow-[0_0_30px_rgba(203,165,78,0.35)]" />
            </div>
            <div className="text-[4rem] md:text-[6rem] font-display text-gold-gradient leading-none tracking-wider pb-3">
              Mix Club
            </div>
            <div className="mt-3 flex items-center justify-center gap-3">
              <div className="h-px w-12 bg-[#cba54e]/30" />
              <span className="text-[#cba54e]/50 text-[10px] uppercase tracking-[0.4em] font-light">
                Aparecida de Goiânia
              </span>
              <div className="h-px w-12 bg-[#cba54e]/30" />
            </div>
          </motion.div>

          {/* Progress bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="w-64 md:w-80"
          >
            <div className="relative h-px bg-white/10 w-full overflow-hidden">
              <motion.div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#cba54e]/60 via-[#cba54e] to-[#cba54e]/60"
                style={{ width: `${progress}%` }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
              {/* Shimmer */}
              <motion.div
                className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                animate={{ x: [-80, 320] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}
              />
            </div>

            <div className="mt-5 flex items-center justify-between">
              <motion.span
                key={status}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="text-white/30 text-xs uppercase tracking-[0.3em]"
              >
                {status}
              </motion.span>
              <span className="text-[#cba54e]/40 text-xs tabular-nums">
                {Math.round(progress)}%
              </span>
            </div>
          </motion.div>

          {/* Bottom decoration */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 1 }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          >
            <div className="w-px h-8 bg-gradient-to-b from-[#cba54e]/20 to-transparent" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
