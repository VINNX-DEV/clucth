"use client";

import type { Server } from "@/lib/types";

/** Tag de clã do servidor — clicável, abre o link de convite (/s/CODIGO) */
export function ServerTag({ server, className = "" }: { server: Server; className?: string }) {
  if (!server.tag) return null;
  const code = server.invites[0]?.code;
  const chip = (
    <span
      className={`shrink-0 rounded border border-neon-amber/40 bg-neon-amber/10 px-1 font-mono text-[8px] font-bold text-neon-amber ${className}`}
      title={code ? `Entrar em ${server.name}` : server.name}
    >
      {server.tag}
    </span>
  );
  if (!code) return chip;
  return (
    <a
      href={`/s/${code}`}
      onClick={(e) => e.stopPropagation()}
      className="shrink-0 transition-opacity hover:opacity-70"
    >
      {chip}
    </a>
  );
}
