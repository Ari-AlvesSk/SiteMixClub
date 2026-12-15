import { useId } from "react";
import { motion } from "framer-motion";

/** “M” oficial da casa, desenhado a partir do letreiro em neon (caixa de 100 × 94). */
const M_PATH =
  "M16.3 0 L49.7 8.4 L50.6 70.6 L53.8 70.6 L69.6 1.5 L100 10.7 L97.9 94.2 L96.5 94.2 L83.3 17.4 L60.8 89.5 L41.5 89.7 L31.6 14.3 L1.8 94.2 L0 94.2 Z";

const place = (scale: number) => `translate(${50 - 50 * scale} ${50 - 47.1 * scale}) scale(${scale})`;

/**
 * Emblema da Mix Club. Nos tamanhos grandes o M aparece dentro do selo dourado; nos pequenos
 * (menu, cabeçalhos) vai só o M, porque os círculos finos somem.
 */
export function LogoMark({
  size = 48,
  animated = false,
  className = "",
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  const gid = `mix-gold-${useId().replace(/:/g, "")}`;
  const gold = `url(#${gid})`;
  const seal = size >= 60;
  const draw = (delay: number) =>
    animated
      ? {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 1.6, delay, ease: [0.65, 0, 0.35, 1] as const },
        }
      : {};

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className} role="img" aria-label="Mix Club">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3DC9B" />
          <stop offset="45%" stopColor="#CBA54E" />
          <stop offset="100%" stopColor={seal ? "#8A6A26" : "#A9853A"} />
        </linearGradient>
      </defs>
      {seal && (
        <>
          <motion.circle cx="50" cy="50" r="47" stroke={gold} strokeWidth="1.2" {...draw(0)} />
          <motion.circle cx="50" cy="50" r="42.5" stroke={gold} strokeWidth="0.5" strokeOpacity="0.6" {...draw(0.15)} />
          {[0, 90, 180, 270].map((deg) => (
            <motion.rect
              key={deg}
              x="48.6"
              y="1.6"
              width="2.8"
              height="2.8"
              fill="#CBA54E"
              transform={`rotate(${deg} 50 50) rotate(45 50 3)`}
              initial={animated ? { opacity: 0 } : undefined}
              animate={animated ? { opacity: 1 } : undefined}
              transition={{ delay: 1.6 }}
            />
          ))}
        </>
      )}
      <g transform={place(seal ? 0.56 : 0.96)}>
        {/* o contorno se desenha primeiro e depois o M se preenche, como o letreiro acendendo */}
        {animated && <motion.path d={M_PATH} stroke={gold} strokeWidth="1.4" strokeLinejoin="round" {...draw(0.4)} />}
        <motion.path
          d={M_PATH}
          fill={gold}
          initial={animated ? { opacity: 0 } : undefined}
          animate={animated ? { opacity: 1 } : undefined}
          transition={{ duration: 0.7, delay: 1.5 }}
        />
      </g>
    </svg>
  );
}

export function Logo({
  size = 44,
  className = "",
  showTagline = false,
}: {
  size?: number;
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-gold-gradient" style={{ fontSize: size * 0.72 }}>
          Mix Club
        </span>
        {showTagline && (
          <span className="mt-1 text-[9px] uppercase tracking-[0.45em] text-foreground/40">Aparecida de Goiânia</span>
        )}
      </span>
    </span>
  );
}
