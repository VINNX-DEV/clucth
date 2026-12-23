"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore, hasPerm } from "@/lib/store";
import { api, setToken } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import type { Channel } from "@/lib/types";
import {
  CalendarDays, Check, ChevronLeft, Coins, Compass, Hash, LayoutList, LogOut, MapPin, Megaphone,
  MessageCircle, Pencil, Plus, Presentation, Settings, Trash2, Volume2, X,
} from "lucide-react";
import { useSessionServers } from "./ServerRail";
import ConversationList from "./ConversationList";
import ChatPanel from "./ChatPanel";
import VoicePanel from "./VoicePanel";
import ProfileModal from "./ProfileModal";
import StoreModal from "./StoreModal";
import { AccountSwitcher, useHoldPress } from "./AccountMenu";
import { UserPreviewHost } from "./UserPreview";
import {
  ChannelEditModal,
  CreateChannelModal,
  CreateServerModal,
  DiscoverModal,
  EventModal,
  ServerSettingsModal,
  UserSettingsModal,
} from "./Modals";
import { Avatar } from "./Avatar";
import MatrixRain from "./MatrixRain";
import Logo from "./Logo";

type Screen = "home" | "dms" | "dm" | "server" | "channel";
type ModalKind = "server" | "channel" | "settings" | "user" | "discover" | "event" | null;

const TYPE_ICON: Record<string, typeof Hash> = {
  text: Hash,
  announcement: Megaphone,
  voice: Volume2,
  stage: Presentation,
  forum: LayoutList,
};
const isVoiceLike = (t: string) => t === "voice" || t === "stage";

export default function MobileChat({ variant }: { variant: "ios" | "android" }) {
  const users = useStore((s) => s.users);
  const channels = useStore((s) => s.channels);
  const dms = useStore((s) => s.dms);
  const sessionId = useStore((s) => s.sessionId);
  const createServer = useStore((s) => s.createServer);
  const createChannel = useStore((s) => s.createChannel);
  const updateChannel = useStore((s) => s.updateChannel);
  const deleteChannel = useStore((s) => s.deleteChannel);
  const createEvent = useStore((s) => s.createEvent);
  const deleteEvent = useStore((s) => s.deleteEvent);
  const toggleEventGoing = useStore((s) => s.toggleEventGoing);
  const logout = useStore((s) => s.logout);

  const servers = useSessionServers();
  const me = users.find((u) => u.id === sessionId);
  const god = me?.isOwner === true;

  const [screen, setScreen] = useState<Screen>("home");
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activeDmId, setActiveDmId] = useState<string | null>(null);
  // canal de voz conectado — persiste ao navegar (estilo Discord)
  const [voiceChannelId, setVoiceChannelId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [editChannel, setEditChannel] = useState<Channel | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showStore, setShowStore] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const { holdProps: acctHold, wasHold: acctWasHold } = useHoldPress(() => setAcctOpen(true));

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId) ?? null,
    [servers, activeServerId]
  );
  const serverChannels = useMemo(
    () => (activeServer ? channels.filter((c) => c.serverId === activeServer.id) : []),
    [channels, activeServer]
  );
  const activeChannel = useMemo(
    () => serverChannels.find((c) => c.id === activeChannelId) ?? null,
    [serverChannels, activeChannelId]
  );
  const activeDm = useMemo(
    () => dms.find((d) => d.id === activeDmId && d.memberIds.includes(sessionId ?? "")) ?? null,
    [dms, activeDmId, sessionId]
  );
  const voiceCh = voiceChannelId ? channels.find((c) => c.id === voiceChannelId) ?? null : null;
  const voiceSrv = voiceCh ? servers.find((s) => s.id === voiceCh.serverId) ?? null : null;
  const voiceFull = !!(voiceCh && screen === "channel" && activeChannel?.id === voiceCh.id);

  const isOwner = activeServer ? activeServer.ownerId === sessionId || god : false;
  const canManageChannels = activeServer ? hasPerm(activeServer, sessionId, "manageChannels") || isOwner : false;
  const canManageEvents = activeServer ? hasPerm(activeServer, sessionId, "manageServer") || isOwner : false;

  // consome convite pendente (vindo de /s/CODIGO após login)
  useEffect(() => {
    if (!sessionId) return;
    const pending = sessionStorage.getItem("cc-pending-invite");
    if (!pending) return;
    sessionStorage.removeItem("cc-pending-invite");
    const code = pending.toUpperCase();
    void (async () => {
      const r = await api.action("joinByCode", [code]).catch(() => null);
      await refreshFromServer();
      const srv = useStore.getState().servers.find((s) => s.invites.some((i) => i.code.toUpperCase() === code));
      if (r?.ok || srv?.memberIds.includes(sessionId)) {
        setActiveServerId(srv?.id ?? null);
        setScreen("server");
      }
    })();
  }, [sessionId]);

  // voz NÃO cai ao trocar de tela — só sai pelo botão desconectar

  const handleLogout = () => {
    void api.logout();
    setToken(null);
    logout();
  };

  const openServer = (id: string) => {
    setActiveServerId(id);
    setActiveChannelId(null);
    setScreen("server");
  };

  const openChannel = (ch: Channel) => {
    setActiveChannelId(ch.id);
    setScreen("channel");
  };

  const handleCreateServer = (name: string, opts: Parameters<typeof createServer>[1]) => {
    const id = createServer(name, opts);
    if (id) { setActiveServerId(id); setScreen("server"); }
  };
  const handleCreateChannel = (name: string, type: Channel["type"]) => {
    if (!activeServer) return;
    const id = createChannel(activeServer.id, name, type);
    setActiveChannelId(id);
    setScreen("channel");
  };

  const acc = variant === "ios" ? "#a78bfa" : "#4ade80";
  const cardRound = variant === "ios" ? "rounded-3xl" : "rounded-2xl";

  const TopBar = ({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) => (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-edge/60 bg-abyss/80 px-3 backdrop-blur">
      {onBack && (
        <button onClick={onBack} className="rounded-lg p-1.5 text-ink-dim hover:bg-panel-2 hover:text-ink">
          <ChevronLeft size={20} />
        </button>
      )}
      <span className="min-w-0 flex-1 truncate font-display text-sm font-bold tracking-wider uppercase" style={{ color: acc }}>{title}</span>
      {right}
    </header>
  );

  const channelIcon = (t: string) => {
    const Icon = TYPE_ICON[t] ?? Hash;
    const color = t === "voice" || t === "stage" ? "text-neon-purple" : t === "announcement" ? "text-neon-amber" : t === "forum" ? "text-neon-pink" : t === "stage" ? "text-neon-lime" : "text-neon-cyan";
    return <Icon size={17} className={color} />;
  };

  return (
    <main className="neon-bg relative flex h-[100dvh] flex-col overflow-hidden" data-layout={variant}>
      <div className="neon-grid pointer-events-none absolute inset-0 opacity-60" />
      <MatrixRain opacity={0.05} />
      <div className="scanlines pointer-events-none absolute inset-0 opacity-60" />
      <div className="crt-vignette pointer-events-none absolute inset-0" />

      {/* ================= HOME ================= */}
      {screen === "home" && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-edge/60 bg-abyss/80 px-4 backdrop-blur">
            <Logo size={26} />
            <div className="flex items-center gap-1.5">
              {me && (
                <button
                  onClick={() => setShowStore(true)}
                  title="Loja — Clutch Coins"
                  className="flex items-center gap-1 rounded-lg border border-neon-amber/30 bg-neon-amber/10 px-2 py-1.5 font-display text-[10px] font-bold text-neon-amber"
                >
                  <Coins size={12} /> {(me.coins ?? 0).toLocaleString("pt-BR")}
                </button>
              )}
              {me && (
                <button
                  onClick={() => { if (!acctWasHold()) setShowProfile(true); }}
                  {...acctHold}
                  className="rounded-full transition-transform hover:scale-105"
                  title="Perfil (segure para contas)"
                >
                  <Avatar user={me} size={32} />
                </button>
              )}
              <button onClick={() => setModal("user")} title="Configurações" className="rounded-lg p-2 text-ink-dim hover:bg-panel-2 hover:text-ink">
                <Settings size={18} />
              </button>
              <button onClick={handleLogout} title="Sair" className="rounded-lg p-2 text-ink-dim hover:bg-neon-red/10 hover:text-neon-red">
                <LogOut size={18} />
              </button>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
            {/* DM card */}
            <button
              onClick={() => setScreen("dms")}
              className={`mb-5 flex w-full items-center gap-3 border border-edge bg-panel/70 p-4 text-left backdrop-blur transition-all ${cardRound} hover:border-neon-purple/50`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-neon-purple/15 text-neon-purple">
                <MessageCircle size={22} />
              </span>
              <span className="flex-1">
                <span className="block font-display text-sm font-bold tracking-wider text-ink uppercase">Mensagens diretas</span>
                <span className="block font-body text-[11px] text-ink-dim">conversas e amigos</span>
              </span>
              <ChevronLeft size={18} className="rotate-180 text-ink-dim" />
            </button>

            {/* servidores */}
            <p className="mb-2 px-1 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Seus grupos</p>
            {servers.length === 0 && (
              <p className="rounded-xl border border-dashed border-edge px-4 py-6 text-center font-body text-xs text-ink-dim/60">
                você ainda não está em nenhum grupo — crie ou entre com convite
              </p>
            )}
            <div className="grid grid-cols-4 gap-3">
              {servers.map((s) => (
                <button key={s.id} onClick={() => openServer(s.id)} className="group flex flex-col items-center gap-1.5">
                  <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-edge bg-panel-2 font-display text-lg text-ink-dim transition-all group-hover:scale-105 group-hover:border-neon-cyan/60 group-hover:text-neon-cyan">
                    {s.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.logo} alt={s.name} className="h-full w-full object-cover" />
                    ) : (
                      s.name.charAt(0).toUpperCase()
                    )}
                  </span>
                  <span className="w-full truncate text-center font-body text-[10px] text-ink-dim group-hover:text-ink">{s.name}</span>
                </button>
              ))}
              <button onClick={() => setModal("server")} className="group flex flex-col items-center gap-1.5">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-edge transition-all group-hover:scale-105" style={{ color: acc }}>
                  <Plus size={24} />
                </span>
                <span className="font-body text-[10px] text-ink-dim">novo</span>
              </button>
              <button onClick={() => setModal("discover")} className="group flex flex-col items-center gap-1.5">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-edge transition-all group-hover:scale-105" style={{ color: acc }}>
                  <Compass size={24} />
                </span>
                <span className="font-body text-[10px] text-ink-dim">entrar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DMS ================= */}
      {screen === "dms" && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <TopBar title="Mensagens" onBack={() => setScreen("home")} />
          <ConversationList
            activeId={activeDmId}
            onOpen={(id) => { setActiveDmId(id); setScreen("dm"); }}
          />
        </div>
      )}

      {screen === "dm" && activeDm && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <TopBar title="" onBack={() => setScreen("dms")} />
          <ChatPanel key={activeDm.id} channel={{ id: activeDm.id, name: activeDm.name ?? "dm" }} dm={activeDm} />
        </div>
      )}

      {/* ================= SERVER (lista de canais) ================= */}
      {screen === "server" && activeServer && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <TopBar
            title={activeServer.name}
            onBack={() => setScreen("home")}
            right={
              isOwner ? (
                <button onClick={() => setModal("settings")} className="rounded-lg p-1.5 text-ink-dim hover:text-neon-cyan">
                  <Settings size={17} />
                </button>
              ) : undefined
            }
          />
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
            {(["text", "announcement", "voice", "stage", "forum"] as const).map((t) => {
              const list = serverChannels.filter((c) => c.type === t);
              if (!list.length) return null;
              const label = t === "text" ? "Canais de texto" : t === "announcement" ? "Avisos" : t === "voice" ? "Canais de voz" : t === "stage" ? "Palcos" : "Fóruns";
              return (
                <div key={t} className="mb-4">
                  <p className="mb-1 px-2 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim/70 uppercase">{label}</p>
                  <div className="space-y-0.5">
                    {list.map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => openChannel(ch)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-body text-[15px] font-semibold text-ink-dim transition-colors hover:bg-panel-2 hover:text-ink active:bg-panel-2"
                      >
                        {channelIcon(ch.type)}
                        <span className="truncate">{ch.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            {serverChannels.length === 0 && (
              <p className="px-4 py-6 text-center font-body text-xs text-ink-dim/60">nenhum canal — crie um!</p>
            )}

            {/* eventos */}
            <div className="mt-2 border-t border-edge/50 px-2 pt-3">
              <div className="mb-1 flex items-center justify-between px-2">
                <span className="font-body text-[10px] font-bold tracking-[0.2em] text-neon-amber/80 uppercase">Eventos</span>
                <button onClick={() => setModal("event")} className="rounded p-1 text-ink-dim hover:text-neon-amber">
                  <Plus size={15} />
                </button>
              </div>
              {activeServer.events.map((ev) => {
                const going = ev.going.includes(sessionId ?? "");
                return (
                  <div key={ev.id} className="mb-1.5 rounded-xl border border-neon-amber/20 bg-neon-amber/5 px-3 py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-body text-sm font-bold text-ink">{ev.name}</p>
                      {canManageEvents && (
                        <button onClick={() => deleteEvent(activeServer.id, ev.id)} className="rounded p-0.5 text-ink-dim/50 hover:text-neon-red">
                          <X size={13} />
                        </button>
                      )}
                    </div>
                    {ev.description && <p className="mt-0.5 font-body text-[11px] text-ink-dim">{ev.description}</p>}
                    <p className="mt-1 flex items-center gap-1 font-body text-[10px] text-neon-amber/80">
                      <CalendarDays size={11} /> {new Date(ev.datetime).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      {ev.location && <span className="ml-1 inline-flex items-center gap-0.5"><MapPin size={10} /> {ev.location}</span>}
                    </p>
                    <button
                      onClick={() => toggleEventGoing(activeServer.id, ev.id)}
                      className={`mt-1.5 rounded-full px-3 py-1 font-body text-[10px] font-bold transition-all ${going ? "bg-neon-lime/20 text-neon-lime" : "bg-edge/60 text-ink-dim"}`}
                    >
                      {going ? <span className="inline-flex items-center gap-1"><Check size={10} /> interessado</span> : "tenho interesse"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* botão criar canal */}
          {canManageChannels && (
            <button
              onClick={() => setModal("channel")}
              className="mx-3 mb-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-edge py-3 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              <Plus size={14} /> Novo canal
            </button>
          )}
        </div>
      )}

      {/* ================= CHANNEL ================= */}
      {screen === "channel" && activeChannel && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          {isVoiceLike(activeChannel.type) ? (
            voiceFull ? null : (
              <div className="flex min-h-0 flex-1 flex-col">
                <TopBar title={activeChannel.name} onBack={() => setScreen("server")} />
                <div className="flex flex-1 flex-col items-center justify-center gap-5 bg-void/40 px-6">
                  <div className="relative">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border border-neon-purple/50 bg-panel text-neon-purple">
                      <Volume2 size={40} strokeWidth={1.5} />
                    </div>
                  </div>
                  <p className="text-center font-body text-sm text-ink-dim">
                    {activeChannel.type === "stage" ? "Palco — entre para apresentar ou conversar." : "Canal de voz — entre para conversar."}
                  </p>
                  <button
                    onClick={() => setVoiceChannelId(activeChannel.id)}
                    className="btn-neon rounded-2xl px-10 py-4 font-display text-sm font-black tracking-[0.3em] uppercase"
                  >
                    Entrar
                  </button>
                </div>
              </div>
            )
          ) : (
            <>
              <TopBar
                title={`# ${activeChannel.name}`}
                onBack={() => setScreen("server")}
                right={canManageChannels ? (
                  <button onClick={() => setEditChannel(activeChannel)} className="rounded-lg p-1.5 text-ink-dim hover:text-neon-cyan">
                    <Pencil size={15} />
                  </button>
                ) : undefined}
              />
              <ChatPanel key={activeChannel.id} channel={activeChannel} server={activeServer!} />
            </>
          )}
        </div>
      )}

      {/* chamada de voz persistente — painel cheio no canal, barra flutuante fora dele */}
      {voiceCh && voiceSrv && (
        <VoicePanel
          key={voiceCh.id}
          channel={voiceCh}
          server={voiceSrv}
          mini={!voiceFull}
          onLeave={() => setVoiceChannelId(null)}
          onJump={() => {
            setActiveServerId(voiceSrv.id);
            setActiveChannelId(voiceCh.id);
            setScreen("channel");
          }}
        />
      )}

      {/* ================= MODAIS ================= */}
      {modal === "server" && <CreateServerModal onClose={() => setModal(null)} onCreate={handleCreateServer} />}
      {modal === "channel" && activeServer && (
        <CreateChannelModal serverName={activeServer.name} onClose={() => setModal(null)} onCreate={handleCreateChannel} />
      )}
      {editChannel && (
        <ChannelEditModal
          channel={editChannel}
          onClose={() => setEditChannel(null)}
          onSave={(name, topic) => { updateChannel(editChannel.id, { name, topic }); setEditChannel(null); }}
          onDelete={() => { deleteChannel(editChannel.id); setEditChannel(null); setScreen("server"); }}
        />
      )}
      {modal === "settings" && activeServer && <ServerSettingsModal server={activeServer} onClose={() => setModal(null)} />}
      {modal === "event" && activeServer && (
        <EventModal
          serverName={activeServer.name}
          onClose={() => setModal(null)}
          onCreate={(ev) => {
            const channel = activeChannel && isVoiceLike(activeChannel.type) ? activeChannel.name : "geral";
            createEvent(activeServer.id, { ...ev, datetime: new Date(ev.datetime).toISOString(), location: ev.location || channel });
          }}
        />
      )}
      {modal === "discover" && <DiscoverModal onClose={() => setModal(null)} />}
      {modal === "user" && <UserSettingsModal onClose={() => setModal(null)} />}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showStore && <StoreModal onClose={() => setShowStore(false)} />}
      <AccountSwitcher open={acctOpen} onClose={() => setAcctOpen(false)} onAddAccount={handleLogout} />
      <UserPreviewHost />
    </main>
  );
}
