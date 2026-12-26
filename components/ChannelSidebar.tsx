"use client";

import {
  CalendarDays, Check, ChevronDown, Hash, HeadphoneOff, LayoutList, MapPin, Megaphone, MicOff, Pencil, Plus, Radio, Settings, Trash2, Volume2, VolumeX, X, Zap,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { levelInfo } from "@/lib/levels";
import { BOOST_COST } from "@/lib/core";
import type { Channel, Server } from "@/lib/types";

const TYPE_META: Record<string, { icon: typeof Hash; color: string; label: string }> = {
  text: { icon: Hash, color: "text-neon-cyan", label: "Canais de texto" },
  announcement: { icon: Megaphone, color: "text-neon-amber", label: "Avisos" },
  voice: { icon: Volume2, color: "text-neon-purple", label: "Canais de voz" },
  stage: { icon: Radio, color: "text-neon-lime", label: "Palcos" },
  forum: { icon: LayoutList, color: "text-neon-pink", label: "Fóruns" },
  media: { icon: LayoutList, color: "text-neon-cyan", label: "Mídia" },
};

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
  const me = useStore((s) => s.users.find((u) => u.id === s.sessionId));
  const myUnread = useStore((s) => (s.sessionId ? s.unread?.[s.sessionId] ?? {} : {}));
  const voicePresence = useStore((s) => s.voicePresence ?? {});
  const voiceStates = useStore((s) => (s as any).voiceStates ?? {});
  const users = useStore((s) => s.users);
  const boostServer = useStore((s) => s.boostServer);
  const updateCategory = useStore((s) => s.updateCategory);
  const deleteCategory = useStore((s) => s.deleteCategory);
  const moveChannel = useStore((s) => s.moveChannel);
  const createCategory = useStore((s) => s.createCategory);
  const lvl = levelInfo(server.level);
  const progress = Math.min(1, (server.impulse ?? 0) / Math.max(1, lvl.impulseMax));
  const maxed = (server.level ?? 0) >= 3 && (server.impulse ?? 0) >= lvl.impulseMax;
  const canBoost = !maxed && (me?.impulse ?? 0) >= BOOST_COST;

  // canal privado: só dono ou quem tem um dos cargos permitidos vê
  const canSee = (c: Channel) => {
    if (!c.private) return true;
    if (server.ownerId === sessionId) return true;
    const myRoles = server.memberRoles[sessionId ?? ""] ?? [];
    return (c.allowedRoleIds ?? []).some((rid) => myRoles.includes(rid));
  };
  const cats = [...(server.categories ?? [])].sort((a, b) => a.position - b.position);
  const byPos = (a: Channel, b: Channel) => (a.position ?? 0) - (b.position ?? 0);
  const visible = channels.filter(canSee);
  const uncategorized = visible.filter((c) => !c.categoryId);
  const groups: { type: string; list: Channel[] }[] = (["text", "voice", "forum", "announcement", "media", "stage"] as const)
    .map((t) => ({ type: t, list: uncategorized.filter((c) => (c.type ?? "text") === t).sort(byPos) }))
    .filter((g) => g.list.length > 0);

  const renderChannel = (ch: Channel) => {
    const active = ch.id === activeChannelId;
    const muted = (mutedIds[sessionId ?? ""] ?? []).includes(ch.id);
    const Icon = TYPE_META[ch.type]?.icon ?? Hash;
    return (
      <div key={ch.id} className="group relative">
        <button
          onClick={() => onSelect(ch.id)}
          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 font-body text-[15px] font-semibold transition-all ${
            active
              ? ch.type === "voice"
                ? "bg-neon-purple/15 text-neon-purple shadow-[inset_2px_0_0_#b0b0b0]"
                : "bg-neon-cyan/10 text-neon-cyan shadow-[inset_2px_0_0_#e8e8e8]"
              : "text-ink-dim hover:bg-panel-2 hover:text-ink"
          }`}
        >
          {ch.icon ? <span className="text-sm">{ch.icon}</span> : <Icon size={15} className={active ? "" : "opacity-60"} />}
          <span className="truncate">{ch.name}</span>
          {ch.locked && <span title="Canal trancado" className="text-[10px]">🔒</span>}
          {(() => {
            const u = myUnread[ch.id];
            if (!u || u.count <= 0 || active) return null;
            return (
              <span
                className={`ml-auto h-2 w-2 shrink-0 rounded-full ${
                  u.mention ? "bg-neon-red shadow-[0_0_6px_#ff4d5e]" : "bg-ink shadow-[0_0_4px_#ffffff66]"
                }`}
                title={u.mention ? "Você foi mencionado" : "Mensagens não lidas"}
              />
            );
          })()}
          {muted && <VolumeX size={12} className="ml-auto text-ink-dim/60" />}
        </button>
        {ch.type === "voice" && (voicePresence[ch.id]?.length ?? 0) > 0 && (
          <div className="mb-1 ml-6 space-y-0.5">
            {voicePresence[ch.id].map((m) => {
              const u = users.find((x) => x.id === m.userId);
              if (!u) return null;
              const vs = (voiceStates as any)[m.userId] ?? {};
              return (
                <div key={m.userId} className="flex items-center gap-1.5 font-body text-[11px] text-ink-dim">
                  <span className="h-1.5 w-1.5 rounded-full bg-neon-lime" />
                  <span className="truncate">{u.displayName}</span>
                  {m.live && <span className="rounded bg-neon-red/20 px-1 font-display text-[8px] font-bold text-neon-red uppercase">live</span>}
                  {vs.deafened ? <HeadphoneOff size={11} className="ml-auto text-neon-red/80" /> : vs.muted ? <MicOff size={11} className="ml-auto text-ink-dim/80" /> : null}
                </div>
              );
            })}
          </div>
        )}
        {canManageChannels && (
          <div className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 gap-0.5 group-hover:flex">
            <button onClick={() => moveChannel(ch.id, -1)} className="rounded bg-panel p-1 text-ink-dim hover:text-neon-cyan" title="Mover para cima">↑</button>
            <button onClick={() => moveChannel(ch.id, 1)} className="rounded bg-panel p-1 text-ink-dim hover:text-neon-cyan" title="Mover para baixo">↓</button>
            <button onClick={() => onEditChannel(ch)} className="rounded bg-panel p-1 text-ink-dim hover:text-neon-cyan" title="Editar">
              <Pencil size={11} />
            </button>
            <button onClick={() => onDeleteChannel(ch)} className="rounded bg-panel p-1 text-ink-dim hover:text-neon-red" title="Excluir">
              <Trash2 size={11} />
            </button>
          </div>
        )}
      </div>
    );
  };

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
          {canManageChannels && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                const n = window.prompt("Nome da nova categoria:");
                if (n?.trim()) createCategory(server.id, n.trim());
              }}
              title="Nova categoria"
              className="rounded p-1 text-ink-dim transition-colors hover:bg-neon-cyan/10 hover:text-neon-cyan"
            >
              <Plus size={15} />
            </button>
          )}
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
        {/* categorias */}
        {cats.map((cat) => {
          const list = visible.filter((c) => c.categoryId === cat.id).sort(byPos);
          const collapsed = !!cat.collapsed;
          return (
            <div key={cat.id} className="mb-3">
              <div className="mb-1 flex items-center justify-between px-2">
                <button
                  onClick={() => updateCategory(server.id, cat.id, { collapsed: !collapsed })}
                  title="Recolher/expandir categoria"
                  className="flex items-center gap-1 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim/70 uppercase hover:text-ink"
                >
                  <ChevronDown size={12} className={`transition-transform ${collapsed ? "-rotate-90" : ""}`} />
                  {cat.name}
                </button>
                {canManageChannels && (
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => {
                        const n = window.prompt("Renomear categoria:", cat.name);
                        if (n?.trim()) updateCategory(server.id, cat.id, { name: n.trim() });
                      }}
                      title="Renomear categoria"
                      className="rounded p-0.5 text-ink-dim hover:text-neon-cyan"
                    >
                      <Pencil size={11} />
                    </button>
                    <button onClick={() => deleteCategory(server.id, cat.id)} title="Excluir categoria" className="rounded p-0.5 text-ink-dim hover:text-neon-red">
                      <X size={12} />
                    </button>
                  </div>
                )}
              </div>
              {!collapsed && <div className="space-y-0.5">{list.map((c) => renderChannel(c))}</div>}
            </div>
          );
        })}

        {groups.map((g) => {
          const meta = TYPE_META[g.type];
          return (
            <div key={g.type} className="mb-3">
              <div className="mb-1 flex items-center justify-between px-2">
                <span className="font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim/70 uppercase">
                  {meta?.label ?? g.type}
                </span>
                {canManageChannels && (
                  <button
                    onClick={onCreateChannel}
                    title="Criar canal"
                    className="rounded p-0.5 text-ink-dim transition-colors hover:bg-neon-cyan/10 hover:text-neon-cyan"
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                )}
              </div>
              <div className="space-y-0.5">{g.list.map((c) => renderChannel(c))}</div>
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
    </aside>
  );
}
