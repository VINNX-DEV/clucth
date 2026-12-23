"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarDays, Check, ChevronDown, Hash, LayoutList, MapPin, Megaphone, Pencil, Plus, Presentation, Settings, Trash2, Volume2, VolumeX, X, Zap,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { levelInfo } from "@/lib/levels";
import { BOOST_COST } from "@/lib/core";
import type { Channel, Server } from "@/lib/types";

const TYPE_META: Record<string, { icon: typeof Hash; color: string; label: string }> = {
  text: { icon: Hash, color: "text-neon-cyan", label: "Canais de texto" },
  announcement: { icon: Megaphone, color: "text-neon-amber", label: "Avisos" },
  voice: { icon: Volume2, color: "text-neon-purple", label: "Canais de voz" },
  stage: { icon: Presentation, color: "text-neon-lime", label: "Palcos" },
  forum: { icon: LayoutList, color: "text-neon-pink", label: "Fóruns" },
};

const isVoiceLike = (t: string) => t === "voice" || t === "stage";

export default function ChannelSidebar({
  server,
  channels,
  activeChannelId,
  onSelect,
  onCreateChannel,
  onOpenMembers,
  onOpenSettings,
  isOwner,
  canManageChannels,
  onEditChannel,
  onDeleteChannel,
  onCreateEvent,
  onToggleGoing,
  onDeleteEvent,
  canManageEvents,
  footer,
}: {
  server: Server;
  channels: Channel[];
  activeChannelId: string | null;
  onSelect: (id: string) => void;
  onCreateChannel: () => void;
  onOpenMembers: () => void;
  onOpenSettings: () => void;
  isOwner: boolean;
  canManageChannels: boolean;
  onEditChannel: (ch: Channel) => void;
  onDeleteChannel: (ch: Channel) => void;
  onCreateEvent: () => void;
  onToggleGoing: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  canManageEvents: boolean;
  footer?: React.ReactNode;
}) {
  const sessionId = useStore((s) => s.sessionId);
  const mutedIds = useStore((s) => s.mutedIds);
  const allUsers = useStore((s) => s.users);
  const voicePresence = useStore((s) => s.voicePresence);
  const me = allUsers.find((u) => u.id === sessionId);
  const boostServer = useStore((s) => s.boostServer);
  const lvl = levelInfo(server.level);
  const progress = Math.min(1, (server.impulse ?? 0) / Math.max(1, lvl.impulseMax));
  const maxed = (server.level ?? 0) >= 3 && (server.impulse ?? 0) >= lvl.impulseMax;
  const canBoost = !maxed && (me?.impulse ?? 0) >= BOOST_COST;

  // celebração de boost/level up — dispara quando o estado compartilhado muda
  const prevProg = useRef({ level: server.level ?? 0, impulse: server.impulse ?? 0 });
  const [celebrate, setCelebrate] = useState<"level" | "boost" | null>(null);
  useEffect(() => {
    const prev = prevProg.current;
    const lvl = server.level ?? 0;
    const imp = server.impulse ?? 0;
    if (lvl > prev.level) setCelebrate("level");
    else if (imp > prev.impulse) setCelebrate("boost");
    prevProg.current = { level: lvl, impulse: imp };
  }, [server.level, server.impulse]);
  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => setCelebrate(null), celebrate === "level" ? 3800 : 2000);
    return () => clearTimeout(t);
  }, [celebrate]);

  const groups: { type: string; list: Channel[] }[] = (["text", "announcement", "voice", "stage", "forum"] as const)
    .map((t) => ({ type: t, list: channels.filter((c) => c.type === t) }))
    .filter((g) => g.list.length > 0);

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-edge/60 bg-panel/80 backdrop-blur">
      <button
        onClick={onOpenMembers}
        className="group flex items-center justify-between border-b border-edge/60 px-4 py-3.5 transition-colors hover:bg-panel-2/80"
      >
        <div className="min-w-0 text-left">
          <span className="block truncate font-display text-sm font-bold tracking-wider text-neon-cyan uppercase">
            {server.name}
          </span>
          {server.description && (
            <span className="block truncate font-body text-[10px] text-ink-dim/70">{server.description}</span>
          )}
        </div>
        <span className="flex shrink-0 items-center gap-1">
          {isOwner && (
            <button
              onClick={(e) => { e.stopPropagation(); onOpenSettings(); }}
              title="Configurações do grupo"
              className="rounded p-1 text-ink-dim transition-colors hover:bg-neon-cyan/10 hover:text-neon-cyan"
            >
              <Settings size={15} />
            </button>
          )}
          <ChevronDown size={16} className="text-ink-dim transition-colors group-hover:text-neon-pink" />
        </span>
      </button>

      {/* barra de boost — estilo Nitro */}
      <div className="border-b border-edge/60 px-4 py-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
            Nv {lvl.level} · {lvl.label}
          </span>
          <button
            onClick={() => boostServer(server.id)}
            disabled={!canBoost}
            title={maxed ? "nível máximo" : `impulsionar por ${BOOST_COST} impulse (você tem ${me?.impulse ?? 0})`}
            className="flex items-center gap-1 rounded-md border border-neon-amber/40 bg-neon-amber/10 px-2 py-0.5 font-display text-[9px] font-bold tracking-widest text-neon-amber uppercase transition-all hover:bg-neon-amber/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Zap size={10} className="fill-neon-amber" /> Boost
          </button>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-edge/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-neon-amber to-neon-pink transition-all duration-500"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="mt-1 font-body text-[9px] text-ink-dim/60">
          {server.impulse ?? 0}/{lvl.impulseMax} impulse{server.tag ? ` · tag [${server.tag}]` : ""}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3">
        {groups.map((g) => {
          const meta = TYPE_META[g.type];
          return (
            <div key={g.type} className="mb-3">
              <div className="mb-1 flex items-center justify-between px-2">
                <span className="font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim/70 uppercase">
                  {meta.label}
                </span>
                {(g.type === "text" || g.type === "announcement") && canManageChannels && (
                  <button
                    onClick={onCreateChannel}
                    title="Criar canal"
                    className="rounded p-0.5 text-ink-dim transition-colors hover:bg-neon-cyan/10 hover:text-neon-cyan"
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                )}
              </div>
              <div className="space-y-0.5">
                {g.list.map((ch) => {
                  const active = ch.id === activeChannelId;
                  const muted = (mutedIds[sessionId ?? ""] ?? []).includes(ch.id);
                  return (
                    <div key={ch.id} className="group relative">
                      <button
                        onClick={() => onSelect(ch.id)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 font-body text-[15px] font-semibold transition-all ${
                          active
                            ? isVoiceLike(ch.type)
                              ? "bg-neon-purple/15 text-neon-purple shadow-[inset_2px_0_0_#b0b0b0]"
                              : ch.type === "announcement"
                                ? "bg-neon-amber/10 text-neon-amber shadow-[inset_2px_0_0_#facc15]"
                                : "bg-neon-cyan/10 text-neon-cyan shadow-[inset_2px_0_0_#e8e8e8]"
                            : "text-ink-dim hover:bg-panel-2 hover:text-ink"
                        }`}
                      >
                        {ch.type === "voice" ? (
                          <Volume2 size={15} className={active ? "text-neon-purple" : "text-ink-dim/60 group-hover:text-neon-purple/70"} />
                        ) : ch.type === "stage" ? (
                          <Presentation size={15} className={active ? "text-neon-lime" : "text-ink-dim/60 group-hover:text-neon-lime/70"} />
                        ) : ch.type === "forum" ? (
                          <LayoutList size={15} className={active ? "text-neon-pink" : "text-ink-dim/60 group-hover:text-neon-pink/70"} />
                        ) : ch.type === "announcement" ? (
                          <Megaphone size={15} className={active ? "text-neon-amber" : "text-ink-dim/60 group-hover:text-neon-amber/70"} />
                        ) : (
                          <Hash size={15} className={active ? "text-neon-cyan" : "text-ink-dim/60 group-hover:text-neon-cyan/70"} />
                        )}
                        <span className="truncate">{ch.name}</span>
                        {muted && <VolumeX size={12} className="ml-auto text-ink-dim/60" />}
                        {active && isVoiceLike(ch.type) && (
                          <span className="ml-auto flex items-end gap-0.5">
                            {[0,1,2].map((i) => (
                              <span key={i} className="w-0.5 animate-pulse rounded-full bg-neon-purple" style={{ height: `${4 + i * 3}px` }} />
                            ))}
                          </span>
                        )}
                        {isVoiceLike(ch.type) && (voicePresence[ch.id]?.length ?? 0) > 0 && (
                          <span className="ml-auto flex -space-x-1.5">
                            {voicePresence[ch.id].slice(0, 4).map((uid2) => {
                              const u = allUsers.find((x) => x.id === uid2);
                              if (!u) return null;
                              return (
                                <span
                                  key={uid2}
                                  title={u.displayName}
                                  className="flex h-5 w-5 items-center justify-center rounded-full border border-abyss bg-panel-2 font-display text-[8px] font-bold text-neon-purple"
                                >
                                  {u.displayName.charAt(0).toUpperCase()}
                                </span>
                              );
                            })}
                            {(voicePresence[ch.id].length > 4) && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-abyss bg-neon-purple/30 font-display text-[8px] font-bold text-neon-purple">
                                +{voicePresence[ch.id].length - 4}
                              </span>
                            )}
                          </span>
                        )}
                      </button>
                      {isVoiceLike(ch.type) && (voicePresence[ch.id]?.length ?? 0) > 0 && (
                        <div className="ml-6 mt-0.5 space-y-0.5">
                          {voicePresence[ch.id].map((uid2) => {
                            const u = allUsers.find((x) => x.id === uid2);
                            if (!u) return null;
                            return (
                              <p key={uid2} className="flex items-center gap-1.5 truncate font-body text-[11px] text-neon-purple/80">
                                <span className="h-1.5 w-1.5 rounded-full bg-neon-lime" />
                                {u.displayName}
                                {u.id === sessionId && <span className="text-ink-dim/50">(você)</span>}
                              </p>
                            );
                          })}
                        </div>
                      )}
                      {canManageChannels && !isVoiceLike(ch.type) && (
                        <div className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 gap-0.5 group-hover:flex">
                          <button
                            onClick={() => onEditChannel(ch)}
                            className="rounded bg-panel p-1 text-ink-dim hover:text-neon-cyan"
                            title="Editar"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            onClick={() => onDeleteChannel(ch)}
                            className="rounded bg-panel p-1 text-ink-dim hover:text-neon-red"
                            title="Excluir"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {channels.length === 0 && (
          <p className="px-2 py-4 text-center font-body text-xs text-ink-dim/60">
            nenhum canal — crie um!
          </p>
        )}

        {/* eventos */}
        <div className="mt-2 border-t border-edge/50 pt-3">
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="font-body text-[10px] font-bold tracking-[0.2em] text-neon-amber/80 uppercase">
              Eventos
            </span>
            <button
              onClick={onCreateEvent}
              className="rounded p-0.5 text-ink-dim transition-colors hover:bg-neon-amber/10 hover:text-neon-amber"
              title="Criar evento"
            >
              <Plus size={14} strokeWidth={2.5} />
            </button>
          </div>
          {server.events.length === 0 && (
            <p className="px-2 py-2 font-body text-[11px] text-ink-dim/50">nenhum evento agendado</p>
          )}
          {server.events.map((ev) => {
            const going = ev.going.includes(sessionId ?? "");
            return (
              <div key={ev.id} className="group mb-1.5 rounded-lg border border-neon-amber/20 bg-neon-amber/5 px-2.5 py-2">
                <div className="flex items-start justify-between gap-1">
                  <p className="font-body text-xs font-bold text-ink">{ev.name}</p>
                  {canManageEvents && (
                    <button
                      onClick={() => onDeleteEvent(ev.id)}
                      className="rounded p-0.5 text-ink-dim/50 hover:text-neon-red"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
                {ev.description && <p className="mt-0.5 font-body text-[10px] text-ink-dim">{ev.description}</p>}
                <p className="mt-1 flex items-center gap-1 font-body text-[10px] text-neon-amber/80">
                  <CalendarDays size={11} /> {fmtDate(ev.datetime)}
                  {ev.location && <span className="ml-1 inline-flex items-center gap-0.5"><MapPin size={10} /> {ev.location}</span>}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    onClick={() => onToggleGoing(ev.id)}
                    className={`rounded-full px-2 py-0.5 font-body text-[10px] font-bold transition-all ${
                      going ? "bg-neon-lime/20 text-neon-lime" : "bg-edge/60 text-ink-dim hover:text-ink"
                    }`}
                  >
                    {going ? <span className="inline-flex items-center gap-1"><Check size={10} /> interessado</span> : "tenho interesse"}
                  </button>
                  <span className="font-body text-[9px] text-ink-dim/60">{ev.going.length} confirmados</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {footer}

      {/* animação de boost / subida de nível */}
      {celebrate && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          <div className="celebrate-burst absolute inset-0" />
          <div className="celebrate-card relative flex flex-col items-center gap-2 rounded-3xl border border-neon-amber/40 bg-abyss/90 px-10 py-6 shadow-[0_0_60px_rgba(250,204,21,0.25)] backdrop-blur">
            <span className="celebrate-emoji text-5xl">{celebrate === "level" ? "🏆" : "⚡"}</span>
            <p className="font-display text-lg font-black tracking-[0.2em] text-neon-amber uppercase">
              {celebrate === "level" ? `Nível ${server.level} — ${lvl.label}!` : "Boost recebido!"}
            </p>
            <p className="font-body text-xs text-ink-dim">
              {celebrate === "level"
                ? "O servidor evoluiu — novos perks desbloqueados"
                : `O servidor ganhou impulso (${server.impulse ?? 0}/${lvl.impulseMax})`}
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
