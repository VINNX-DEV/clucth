"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, hasPerm } from "@/lib/store";
import { api, setToken, setSessionHint } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import { Compass, Plus, Volume2 } from "lucide-react";
import ServerRail, { useSessionServers } from "./ServerRail";
import ChannelSidebar from "./ChannelSidebar";
import ConversationList from "./ConversationList";
import ChatPanel from "./ChatPanel";
import VoicePanel from "./VoicePanel";
import MemberList from "./MemberList";
import MatrixRain from "./MatrixRain";
import ProfileModal from "./ProfileModal";
import UserBar from "./UserBar";
import StoreModal from "./StoreModal";
import BoostEffects from "./BoostEffects";
import { UserPreviewHost } from "./UserPreview";
import { wsUrl } from "@/lib/voice";
import { applyTheme, getTheme, applyDensity, getDensity } from "@/lib/themes";
import { OwnerPanelModal, DevPanelModal } from "./AdminPanels";
import { Bell } from "lucide-react";
import {
  ChannelEditModal,
  CreateChannelModal,
  CreateServerModal,
  DiscoverModal,
  EventModal,
  ServerSettingsModal,
  UserSettingsModal,
} from "./Modals";
import { LogoFull } from "./Logo";
import type { Channel } from "@/lib/types";
import { usePresence } from "@/lib/usePresence";

type ModalKind =
  | "server" | "channel" | "settings" | "user"
  | "discover" | "event" | null;

export default function ChatApp() {
  const router = useRouter();
  usePresence();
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

  const [view, setView] = useState<"server" | "dm">("server");
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activeDmId, setActiveDmId] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(true);
  const [modal, setModal] = useState<ModalKind>(null);
  const [editChannel, setEditChannel] = useState<Channel | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [adminModal, setAdminModal] = useState<"owner" | "dev" | null>(null);
  const [voiceChannelId, setVoiceChannelId] = useState<string | null>(null);
  const [showStore, setShowStore] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const boostFx = useStore((s) => s.boostFx);
  const clearBoostFx = useStore((s) => s.clearBoostFx);
  const allNotifs = useStore((s) => s.notifications ?? []);
  const markNotificationsRead = useStore((s) => s.markNotificationsRead);
  const updateProfile = useStore((s) => s.updateProfile);
  const myNotifs = allNotifs.filter((n) => n.userId === sessionId);
  const unreadNotifs = myNotifs.filter((n) => !n.read).length;
  const setVoicePresenceAll = useStore((s) => s.setVoicePresenceAll);

  // aplica o tema e a densidade salvos ao abrir
  useEffect(() => { applyTheme(getTheme()); applyDensity(getDensity()); }, []);

  // layout único: PC
  useEffect(() => {
    if (me && me.layout !== "pc") updateProfile({ layout: "pc" });
  }, [me?.id, me?.layout, updateProfile]);

  // presença de voz global via WS (quem está em call / transmitindo tela)
  useEffect(() => {
    let ws: WebSocket | null = null;
    let closed = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      try {
        ws = new WebSocket(wsUrl());
        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data));
            if (msg.t === "presence") setVoicePresenceAll(msg.rooms ?? {});
          } catch {}
        };
        ws.onclose = () => { if (!closed) retry = setTimeout(connect, 3000); };
        ws.onerror = () => { try { ws?.close(); } catch {} };
      } catch {}
    };
    connect();
    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      try { ws?.close(); } catch {}
    };
  }, [setVoicePresenceAll]);

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId) ?? servers[0] ?? null,
    [servers, activeServerId]
  );

  const serverChannels = useMemo(
    () => (activeServer ? channels.filter((c) => c.serverId === activeServer.id) : []),
    [channels, activeServer]
  );

  const activeChannel = useMemo(
    () => serverChannels.find((c) => c.id === activeChannelId) ?? serverChannels.find((c) => c.type === "text") ?? serverChannels[0] ?? null,
    [serverChannels, activeChannelId]
  );

  const activeDm = useMemo(
    () => dms.find((d) => d.id === activeDmId && d.memberIds.includes(sessionId ?? "")) ?? null,
    [dms, activeDmId, sessionId]
  );

  useEffect(() => {
    if (activeServer && !serverChannels.some((c) => c.id === activeChannelId)) {
      setActiveChannelId(serverChannels.find((c) => c.type === "text")?.id ?? serverChannels[0]?.id ?? null);
    }
  }, [activeServer, serverChannels, activeChannelId]);

  // consome convite pendente (vindo da página /invite após login)
  // usa a API direto — a store local pode ainda não ter sincronizado os servidores
  useEffect(() => {
    if (!sessionId) return;
    const pending = sessionStorage.getItem("cc-pending-invite");
    if (!pending) return;
    sessionStorage.removeItem("cc-pending-invite");
    const code = pending.toUpperCase();
    void (async () => {
      const r = await api.action("joinByCode", [code]).catch(() => null);
      await refreshFromServer();
      const srv = useStore
        .getState()
        .servers.find((s) => s.invites.some((i) => i.code.toUpperCase() === code));
      const joined = srv?.memberIds.includes(sessionId) ?? false;
      if (r?.ok || joined) {
        setView("server");
        setActiveServerId(srv?.id ?? null);
        setActiveChannelId(null);
      }
    })();
  }, [sessionId]);

  const isOwner = activeServer?.ownerId === sessionId || god;
  const canManageChannels = activeServer ? hasPerm(activeServer, sessionId, "manageChannels") || isOwner : false;
  const canManageEvents = activeServer ? hasPerm(activeServer, sessionId, "manageServer") || isOwner : false;

  const handleCreateServer = (name: string, opts: Parameters<typeof createServer>[1]) => {
    const id = createServer(name, opts);
    if (id) {
      setActiveServerId(id);
      setActiveChannelId(null);
      setView("server");
    }
  };

  const handleCreateChannel = (name: string, type: "text" | "voice" | "forum" | "announcement" | "stage") => {
    if (!activeServer) return;
    const id = createChannel(activeServer.id, name, type);
    setActiveChannelId(id);
  };

  const handleLogout = () => {
    void api.logout();
    setToken(null);
    setSessionHint(null);
    try { localStorage.removeItem("cc-remember"); } catch {}
    logout();
    router.replace("/auth");
  };

  const joinVoice = () => {
    if (activeChannel?.type === "voice") setVoiceChannelId(activeChannel.id);
  };

  const openDmView = () => {
    setView("dm");
  };

  const openServerView = (id: string) => {
    setView("server");
    setActiveServerId(id);
    setActiveChannelId(null);
  };

  // chamada persistente: painel cheio no canal de voz, barra flutuante fora dele
  const voiceCh = voiceChannelId ? channels.find((c) => c.id === voiceChannelId) ?? null : null;
  const voiceSrv = voiceCh ? servers.find((s) => s.id === voiceCh.serverId) ?? null : null;
  const voiceFull = !!(voiceCh && activeChannel?.id === voiceCh.id);

  const userBar = (
    <UserBar
      onOpenProfile={() => setShowProfile(true)}
      onOpenSettings={() => setModal("user")}
      onLogout={handleLogout}
      onOpenOwner={me?.isOwner ? () => setAdminModal("owner") : undefined}
      onOpenDev={me?.isDev || me?.isAdmin ? () => setAdminModal("dev") : undefined}
    />
  );

  return (
    <main className="neon-bg animate-panel-in relative flex h-screen flex-col overflow-hidden">
      <div className="neon-grid pointer-events-none absolute inset-0 opacity-60" />
      <MatrixRain opacity={0.05} />
      <div className="scanlines pointer-events-none absolute inset-0 opacity-60" />
      <div className="crt-vignette pointer-events-none absolute inset-0" />

      {/* top bar */}
      <header className="relative z-10 flex h-12 shrink-0 items-center gap-3 border-b border-edge/60 bg-abyss/80 px-4 backdrop-blur">
        <LogoFull />
        <div className="mx-2 h-5 w-px bg-edge" />
        <span className="hidden font-body text-xs tracking-widest text-ink-dim uppercase md:block">
          {view === "dm" ? "mensagens diretas" : activeServer?.name ?? "selecione um grupo"}
        </span>
      </header>

      {/* corpo */}
      <div className="relative z-10 flex min-h-0 flex-1">
        <ServerRail
          servers={servers}
          activeId={activeServer?.id ?? null}
          view={view}
          onSelect={openServerView}
          onCreate={() => setModal("server")}
          onOpenDm={openDmView}
          onOpenDiscover={() => setModal("discover")}
          onOpenStore={() => setShowStore(true)}
        />

        {view === "dm" ? (
          <>
            <ConversationList activeId={activeDmId} onOpen={setActiveDmId} footer={userBar} />
            {activeDm ? (
              <ChatPanel
                key={activeDm.id}
                channel={{ id: activeDm.id, name: activeDm.name ?? "dm" }}
                dm={activeDm}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3">
                <div className="font-display text-2xl font-black tracking-[0.3em] text-neon-pink/60 uppercase">
                  Mensagens diretas
                </div>
                <p className="max-w-xs text-center font-body text-sm text-ink-dim">
                  Selecione uma conversa ou adicione amigos na aba Amigos.
                </p>
              </div>
            )}
          </>
        ) : activeServer ? (
          <>
            <ChannelSidebar
              server={activeServer}
              channels={serverChannels}
              activeChannelId={activeChannel?.id ?? null}
              onSelect={setActiveChannelId}
              onCreateChannel={() => setModal("channel")}
              onOpenMembers={() => setShowMembers((v) => !v)}
              onOpenSettings={() => setModal("settings")}
              isOwner={!!isOwner}
              canManageChannels={canManageChannels}
              onEditChannel={setEditChannel}
              onDeleteChannel={(ch) => deleteChannel(ch.id)}
              onCreateEvent={() => setModal("event")}
              onToggleGoing={(eid) => toggleEventGoing(activeServer.id, eid)}
              onDeleteEvent={(eid) => deleteEvent(activeServer.id, eid)}
              canManageEvents={canManageEvents}
              footer={userBar}
            />
            {activeChannel ? (
              activeChannel.type === "voice" ? (
                voiceChannelId === activeChannel.id ? (
                  <VoicePanel
                    key={activeChannel.id}
                    channel={activeChannel}
                    server={activeServer}
                    onLeave={() => setVoiceChannelId(null)}
                  />
                ) : (
                  <VoiceLobby channel={activeChannel} onJoin={joinVoice} />
                )
              ) : (
                <ChatPanel
                  key={activeChannel.id}
                  channel={activeChannel}
                  server={activeServer}
                  onToggleMembers={() => setShowMembers((v) => !v)}
                />
              )
            ) : (
              <div className="flex flex-1 items-center justify-center font-body text-ink-dim">
                selecione ou crie um canal
              </div>
            )}
            {showMembers && !voiceChannelId && <MemberList server={activeServer} />}
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <div className="font-display text-2xl font-black tracking-[0.3em] text-neon-cyan/60 uppercase">
              Nenhum grupo
            </div>
            <p className="max-w-xs text-center font-body text-sm text-ink-dim">
              Crie seu primeiro grupo ou explore os públicos no botão de descoberta
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setModal("server")}
                className="btn-neon flex items-center gap-2 rounded-xl px-6 py-3 font-display text-xs font-bold tracking-[0.25em] uppercase"
              >
                <Plus size={14} strokeWidth={2.5} /> Criar grupo
              </button>
              <button
                onClick={() => setModal("discover")}
                className="btn-ghost flex items-center gap-2 rounded-xl px-6 py-3 font-display text-xs font-bold tracking-[0.25em] uppercase"
              >
                <Compass size={14} /> Explorar
              </button>
            </div>
            <button
              onClick={() => setShowStore(true)}
              className="btn-ghost mt-3 flex items-center gap-2 rounded-xl px-6 py-3 font-display text-xs font-bold tracking-[0.25em] uppercase"
            >
              🛒 Loja
            </button>
          </div>
        )}
      </div>

      {/* modais */}
      {modal === "server" && (
        <CreateServerModal onClose={() => setModal(null)} onCreate={handleCreateServer} />
      )}
      {modal === "channel" && activeServer && (
        <CreateChannelModal
          serverName={activeServer.name}
          onClose={() => setModal(null)}
          onCreate={handleCreateChannel}
        />
      )}
      {editChannel && (
        <ChannelEditModal
          channel={editChannel}
          roles={activeServer?.roles ?? []}
          categories={(activeServer?.categories ?? []).map((c) => ({ id: c.id, name: c.name }))}
          onClose={() => setEditChannel(null)}
          onSave={(name, topic, priv, allowedRoleIds, extra) =>
            updateChannel(editChannel.id, {
              name, topic, private: priv, allowedRoleIds,
              ...(extra ?? {}),
            } as any)
          }
          onDelete={() => deleteChannel(editChannel.id)}
        />
      )}
      {modal === "settings" && activeServer && (
        <ServerSettingsModal server={activeServer} onClose={() => setModal(null)} />
      )}
      {modal === "event" && activeServer && (
        <EventModal
          serverName={activeServer.name}
          onClose={() => setModal(null)}
          onCreate={(ev) => {
            const channel = activeChannel?.type === "voice" ? activeChannel.name : "geral";
            createEvent(activeServer.id, { ...ev, datetime: new Date(ev.datetime).toISOString(), location: ev.location || channel });
          }}
        />
      )}
      {modal === "discover" && <DiscoverModal onClose={() => setModal(null)} />}
      {modal === "user" && <UserSettingsModal onClose={() => setModal(null)} />}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} onOpenStore={() => { setShowProfile(false); setShowStore(true); }} />}
      {adminModal === "owner" && <OwnerPanelModal onClose={() => setAdminModal(null)} />}
      {adminModal === "dev" && <DevPanelModal onClose={() => setAdminModal(null)} />}
      {showStore && <StoreModal onClose={() => setShowStore(false)} />}

      {/* notificações do site */}
      <div className="fixed top-3 right-3 z-[60] flex items-center gap-2">
        <button
          onClick={() => { setShowNotifs((v) => !v); if (!showNotifs) markNotificationsRead(); }}
          className="glass relative flex h-9 w-9 items-center justify-center rounded-xl text-ink-dim transition-colors hover:text-neon-cyan"
          title="Notificações"
        >
          <Bell size={16} />
          {unreadNotifs > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-neon-red px-1 font-display text-[9px] font-bold text-white">
              {unreadNotifs}
            </span>
          )}
        </button>
        {showNotifs && (
          <div className="glass absolute top-11 right-0 max-h-80 w-80 overflow-y-auto rounded-xl p-2">
            <p className="mb-1 px-1 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Notificações</p>
            {myNotifs.length === 0 ? (
              <p className="px-2 py-3 font-body text-xs text-ink-dim">Nada por aqui ainda.</p>
            ) : (
              myNotifs.slice(0, 40).map((n) => (
                <div key={n.id} className="rounded-lg px-2 py-1.5 hover:bg-panel-2">
                  <p className="font-body text-xs font-bold" style={{ color: n.kind === "mention" || n.kind === "everyone" ? "#ff4d5e" : undefined }}>
                    {n.title}
                  </p>
                  <p className="font-body text-[11px] text-ink-dim">{n.body}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* chamada de voz persistente — barra flutuante quando o usuário navega para outro canal */}
      {voiceCh && voiceSrv && !voiceFull && (
        <VoicePanel
          key={voiceCh.id}
          channel={voiceCh}
          server={voiceSrv}
          mini
          onLeave={() => setVoiceChannelId(null)}
          onJump={() => {
            setView("server");
            setActiveServerId(voiceSrv.id);
            setActiveChannelId(voiceCh.id);
          }}
        />
      )}

      <UserPreviewHost />
      {boostFx && (
        <BoostEffects
          eventId={boostFx.id}
          username={boostFx.username}
          serverName={boostFx.serverName}
          previousLevel={boostFx.previousLevel}
          newLevel={boostFx.newLevel}
          onDone={clearBoostFx}
        />
      )}
    </main>
  );
}

function VoiceLobby({ channel, onJoin }: { channel: Channel; onJoin: () => void }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 bg-void/40">
      <div className="relative">
        <div className="flex h-28 w-28 animate-float-slow items-center justify-center rounded-full border border-neon-purple/50 bg-panel text-neon-purple glow-pink">
          <Volume2 size={44} strokeWidth={1.5} />
        </div>
        <span className="absolute inset-0 animate-ping rounded-full border border-neon-purple/30" />
      </div>
      <div className="text-center">
        <h2 className="font-display text-xl font-black tracking-[0.25em] text-ink uppercase">{channel.name}</h2>
        <p className="mt-2 font-body text-sm text-ink-dim">
          Canal de voz — entre para conversar e transmitir sua tela.
        </p>
      </div>
      <button
        onClick={onJoin}
        className="btn-neon rounded-2xl px-10 py-4 font-display text-sm font-black tracking-[0.3em] uppercase"
      >
        Entrar na chamada
      </button>
    </section>
  );
}
