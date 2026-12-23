"use client";

import { Compass, Globe, MessageCircle, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Server } from "@/lib/types";

// baseline de leitura: mensagens anteriores à abertura do app não contam como não-lidas
const BOOT_TS = Date.now();

export default function ServerRail({
  servers,
  activeId,
  view,
  onSelect,
  onCreate,
  onOpenDm,
  onOpenDiscover,
}: {
  servers: Server[];
  activeId: string | null;
  view: "server" | "dm";
  onSelect: (id: string) => void;
  onCreate: () => void;
  onOpenDm: () => void;
  onOpenDiscover: () => void;
}) {
  const sessionId = useStore((s) => s.sessionId);
  const channels = useStore((s) => s.channels);
  const messages = useStore((s) => s.messages);
  const readStamp = useStore((s) => s.readStamp);
  const voicePresence = useStore((s) => s.voicePresence);

  // status de leitura por servidor: "mention" (vermelho) | "unread" (branco) | null
  const serverStatus = (srv: Server): "mention" | "unread" | null => {
    let unread = false;
    for (const ch of channels) {
      if (ch.serverId !== srv.id) continue;
      const baseline = readStamp[ch.id] ?? BOOT_TS;
      for (const m of messages[ch.id] ?? []) {
        if (m.ts <= baseline || m.system) continue;
        if (sessionId && (m.everyone || m.mentions?.includes(sessionId))) return "mention";
        unread = true;
      }
    }
    return unread ? "unread" : null;
  };

  const hasVoice = (srv: Server) =>
    channels.some((c) => c.serverId === srv.id && (voicePresence[c.id]?.length ?? 0) > 0);

  return (
    <nav className="flex w-[60px] shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-edge/60 bg-abyss/70 py-3 backdrop-blur sm:w-[76px] sm:gap-2.5 sm:py-4">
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

      <div className="my-1 h-px w-8 bg-edge" />

      {servers.map((s) => {
        const active = view === "server" && s.id === activeId;
        const status = serverStatus(s);
        const inVoice = hasVoice(s);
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
            {/* badge de não-lida: vermelho = menção, branco = mensagem normal */}
            {status && (
              <span
                className={`absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full px-1 text-center font-display text-[9px] font-black leading-4 text-black ${
                  status === "mention" ? "bg-neon-red shadow-[0_0_8px_#f87171]" : "bg-white/90"
                }`}
              >
                !
              </span>
            )}
            {/* alguém em call de voz */}
            {inVoice && (
              <span className="absolute -bottom-0.5 -left-0.5 h-3.5 w-3.5 rounded-full border-2 border-abyss bg-neon-lime" title="Em chamada de voz" />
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
