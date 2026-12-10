import { useId } from "react";
import { motion } from "framer-motion";

/**
 * Emblema da Mix Club: dois anéis entrelaçados (o “mix”) com o monograma M.
 * Troque por um arquivo da logo oficial quando tiver (public/logo.svg).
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
  const draw = (delay: number) =>
    animated
      ? {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 1.6, delay, ease: [0.65, 0, 0.35, 1] as const },
        }
      : {};

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      role="img"
      aria-label="Mix Club"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3DC9B" />
          <stop offset="45%" stopColor="#CBA54E" />
          <stop offset="100%" stopColor="#8A6A26" />
        </linearGradient>
      </defs>
      <motion.circle cx="50" cy="50" r="47" stroke={gold} strokeWidth="1.2" {...draw(0)} />
      <motion.circle cx="50" cy="50" r="42.5" stroke={gold} strokeWidth="0.5" strokeOpacity="0.6" {...draw(0.15)} />
      <motion.circle cx="40" cy="50" r="21" stroke={gold} strokeWidth="1.4" strokeOpacity="0.55" {...draw(0.35)} />
      <motion.circle cx="60" cy="50" r="21" stroke={gold} strokeWidth="1.4" strokeOpacity="0.55" {...draw(0.45)} />
      <motion.path
        d="M30 68 V33 L50 55 L70 33 V68"
        stroke={gold}
        strokeWidth="5"
        strokeLinecap="square"
        strokeLinejoin="miter"
        {...draw(0.7)}
      />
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
