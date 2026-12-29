import { useState } from 'react';
import { motion } from 'motion/react';
import { Siren } from 'lucide-react';

interface SosPanicButtonProps {
  onTrigger: () => void;
  label?: string;
  sublabel?: string;
  className?: string;
}

export function SosPanicButton({
  onTrigger,
  label = 'SOS · PANIC',
  sublabel = 'Tap for instant Golden Hour',
  className = '',
}: SosPanicButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const handleClick = () => {
    setPressed(true);
    setRippleKey((k) => k + 1);
    window.setTimeout(() => {
      onTrigger();
      setPressed(false);
    }, 260);
  };

  return (
    <div className={`relative flex w-full items-center justify-center ${className}`}>
      {/* Expanding shockwave ripple when pressed */}
      {rippleKey > 0 && (
        <motion.span
          key={rippleKey}
          aria-hidden="true"
          initial={{ scale: 0.9, opacity: 0.7 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 rounded-full bg-red-500/50"
        />
      )}

      {/* Subtle ambient idle pulse ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1.5 rounded-full border border-red-500/35 animate-halo"
      />

      {/* Tactile 3D push-down SOS button */}
      <motion.button
        type="button"
        onClick={handleClick}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.92, y: 4 }}
        animate={pressed ? { scale: 0.92, y: 4 } : { scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 520, damping: 24 }}
        aria-label="SOS Panic Button — Start Golden Hour immediately"
        className="relative flex min-h-[72px] w-full items-center justify-center gap-3 overflow-hidden rounded-full border border-red-400/50 bg-gradient-to-b from-red-500 via-red-600 to-red-700 px-6 py-3 text-white shadow-[0_6px_0_0_#991b1b,0_12px_28px_-4px_rgba(220,38,38,0.55)] transition-shadow active:shadow-[0_1px_0_0_#991b1b,0_4px_12px_rgba(220,38,38,0.45)] cursor-pointer select-none"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30">
          <Siren
            className={`h-6 w-6 transition-transform duration-150 ${
              pressed ? 'scale-90 rotate-12' : ''
            }`}
          />
        </span>
        <span className="text-left leading-tight">
          <span className="block text-[17px] font-black tracking-wide">
            {pressed ? 'Launching…' : label}
          </span>
          <span className="block text-[11px] font-semibold text-red-100">
            {sublabel}
          </span>
        </span>
      </motion.button>
    </div>
  );
}
