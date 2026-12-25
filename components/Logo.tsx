/** Logo CLUTCH: raio prateado em badge preto — marca de jogo/comunidade */
export default function Logo({ size = 34, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-label="Clutch"
    >
      <defs>
        <linearGradient id="lg-clutch" x1="0" y1="0" x2="32" y2="32">
          <stop offset="0%" stopColor="#fafafa" />
          <stop offset="55%" stopColor="#c4c4c4" />
          <stop offset="100%" stopColor="#7a7a7a" />
        </linearGradient>
        <linearGradient id="lg-clutch-bolt" x1="6" y1="3" x2="26" y2="29">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#9a9a9a" />
        </linearGradient>
      </defs>
      {/* badge hexagonal */}
      <path
        d="M16 1.5 L28.5 8.5 V23.5 L16 30.5 L3.5 23.5 V8.5 Z"
        stroke="url(#lg-clutch)"
        strokeWidth="1.4"
        fill="#0a0a0a"
      />
      {/* raio (clutch) */}
      <path
        d="M17.8 5 L9.8 17.5 H14.6 L13 27 L23.4 14 H18.4 L19.6 5 Z"
        fill="url(#lg-clutch-bolt)"
      />
    </svg>
  );
}

/** Versão com texto */
export function LogoFull({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Logo size={36} />
      <div className="leading-none">
        <div className="font-display text-base font-black tracking-[0.3em] text-ink">
          CLUT<span className="text-ink-dim">CH</span>
        </div>
        <div className="mt-0.5 font-mono text-[9px] tracking-[0.3em] text-ink-dim">
          BETA v5.7 <span className="caret" />
        </div>
      </div>
    </div>
  );
}
