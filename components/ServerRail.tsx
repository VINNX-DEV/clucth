"use client";

import { Compass, Globe, MessageCircle, Phone, Plus, ShoppingBag } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Server } from "@/lib/types";

export default function ServerRail({
  servers,
  activeId,
  view,
  onSelect,
  onCreate,
  onOpenDm,
  onOpenDiscover,
  onOpenStore,
}: {
  servers: Server[];
  activeId: string | null;
  view: "server" | "dm";
  onSelect: (id: string) => void;
  onCreate: () => void;
  onOpenDm: () => void;
  onOpenDiscover: () => void;
  onOpenStore?: () => void;
}) {
  const voicePresence = useStore((s) => s.voicePresence ?? {});
  const channels = useStore((s) => s.channels);
  return (
    <nav className="flex w-[76px] shrink-0 flex-col items-center gap-2.5 overflow-y-auto border-r border-edge/60 bg-abyss/70 py-4 backdrop-blur">
      {/* DM + descoberta fixos no topo */}
      <button
        onClick={onOpenDm}
        title="Mensagens diretas"
        className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-all ${
          view === "dm"
            ? "bg-gradient-to-br from-neon-pink/40 to-neon-purple/40 text-neon-pink glow-pink scale-105"
            : "bg-panel-2 text-ink-dim border border-edge hover:border-neon-pink/60 hover:text-neon-pink"
        }`}
      >
        <MessageCircle size={22} strokeWidth={2.2} />
      </button>
      <button
        onClick={onOpenDiscover}
        title="Descobrir grupos"
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-panel-2 text-ink-dim border border-edge transition-all hover:border-neon-cyan/60 hover:text-neon-cyan"
      >
        <Compass size={22} strokeWidth={2.2} />
      </button>
      {onOpenStore && (
        <button
          onClick={onOpenStore}
          title="Loja — Clutch Coins"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-panel-2 text-ink-dim border border-edge transition-all hover:border-neon-amber/60 hover:text-neon-amber"
        >
          <ShoppingBag size={22} strokeWidth={2.2} />
        </button>
      )}

      <div className="my-1 h-px w-8 bg-edge" />

      {servers.map((s) => {
        const active = view === "server" && s.id === activeId;
        const inCall = channels.some((c) => c.serverId === s.id && c.type === "voice" && (voicePresence[c.id]?.length ?? 0) > 0);
        return (
          <button key={s.id} onClick={() => onSelect(s.id)} title={s.name} className="group relative">
            <span
              className={`absolute top-1/2 left-[-14px] h-8 w-1 -translate-y-1/2 rounded-r transition-all ${
                active ? "bg-neon-cyan shadow-[0_0_10px_#e8e8e8]" : "bg-transparent group-hover:bg-neon-pink/70"
              }`}
            />
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-2xl font-display text-base font-black transition-all duration-200 ${
                active
                  ? "bg-gradient-to-br from-neon-cyan/30 to-neon-purple/30 text-neon-cyan glow-cyan scale-105"
                  : "bg-panel-2 text-ink-dim border border-edge group-hover:border-neon-pink/60 group-hover:text-neon-pink"
              }`}
            >
              {s.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logo} alt={s.name} className="h-full w-full rounded-2xl object-cover" />
              ) : (
                s.name.replace(/[^a-zA-ZÀ-ÿ0-9 ]/g, "").charAt(0).toUpperCase() || "#"
              )}
            </span>
            {s.public && (
              <span className="absolute -right-0.5 -bottom-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-abyss text-ink-dim">
                <Globe size={9} strokeWidth={2.5} />
              </span>
            )}
            {inCall && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-neon-lime/50 bg-abyss text-neon-lime shadow-[0_0_8px_#4ade8066]">
                <Phone size={9} strokeWidth={2.5} />
              </span>
            )}
          </button>
        );
      })}

      <div className="flex flex-col items-center gap-1">
        <button
          onClick={onCreate}
          title="Criar grupo"
          className="btn-ghost flex h-12 w-12 items-center justify-center rounded-2xl"
        >
          <Plus size={24} strokeWidth={2.5} />
        </button>
        <span className="font-body text-[8px] font-bold tracking-widest text-ink-dim/60 uppercase">
          novo grupo
        </span>
      </div>

      <div className="mt-auto px-1 text-center font-body text-[9px] leading-tight tracking-widest text-ink-dim/50 uppercase [writing-mode:vertical-rl]">
        clutch
      </div>
    </nav>
  );
}

export function useSessionServers() {
  const sessionId = useStore((s) => s.sessionId);
  const servers = useStore((s) => s.servers);
  return servers.filter((s) => sessionId && s.memberIds.includes(sessionId));
}
