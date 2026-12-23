"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, hasPerm } from "@/lib/store";
import { api, setToken } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import { Compass, Menu, Plus, Volume2 } from "lucide-react";
import BoostEffects from "./BoostEffects";
import ServerRail, { useSessionServers } from "./ServerRail";
import ChannelSidebar from "./ChannelSidebar";
import ConversationList from "./ConversationList";
import ChatPanel from "./ChatPanel";
import VoicePanel from "./VoicePanel";
import MemberList from "./MemberList";
import MatrixRain from "./MatrixRain";
import ProfileModal from "./ProfileModal";
import StoreModal from "./StoreModal";
import { UserPreviewHost } from "./UserPreview";
import UserBar from "./UserBar";
import { OwnerPanelModal, DevPanelModal } from "./AdminPanels";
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

type ModalKind =
  | "server" | "channel" | "settings" | "user"
  | "discover" | "event" | null;

export default function ChatApp() {
  const router = useRouter();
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
  const layout = useStore((s) => s.settings.layout);

  const servers = useSessionServers();
  const me = users.find((u) => u.id === sessionId);
  const god = me?.isOwner === true;

  const [view, setView] = useState<"server" | "dm">("server");
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activeDmId, setActiveDmId] = useState<string | null>(null);
  const [chanOpen, setChanOpen] = useState(false);
  const [boostFx, setBoostFx] = useState<{ id: string; name: string; prev: number; lvl: number } | null>(null);
  const lastBoostSeen = useRef<Record<string, { level: number; impulse: number }>>({});
  const allUsers = useStore((s) => s.users);
  const [showMembers, setShowMembers] = useState(true);
  const [modal, setModal] = useState<ModalKind>(null);
  const [editChannel, setEditChannel] = useState<Channel | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showStore, setShowStore] = useState(false);
  const [adminModal, setAdminModal] = useState<"owner" | "dev" | null>(null);
  // canal de voz conectado — persiste ao navegar entre canais/DMs (estilo Discord)
  const [voiceChannelId, setVoiceChannelId] = useState<string | null>(null);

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

  // canal de voz conectado (persiste entre telas)
  const voiceCh = voiceChannelId ? channels.find((c) => c.id === voiceChannelId) ?? null : null;
  const voiceSrv = voiceCh ? servers.find((s) => s.id === voiceCh.serverId) ?? null : null;
  const voiceFull = !!(voiceCh && view === "server" && activeChannel?.id === voiceCh.id);

  // detecta boost/level-up do servidor ativo → dispara efeito full-screen
  useEffect(() => {
    if (!activeServer) return;
    const cur = { level: activeServer.level ?? 0, impulse: activeServer.impulse ?? 0 };
    const prev = lastBoostSeen.current[activeServer.id];
    lastBoostSeen.current[activeServer.id] = cur;
    if (!prev) return;
    const grew = cur.level > prev.level || (cur.level === prev.level && cur.impulse > prev.impulse);
    if (!grew || boostFx) return;
    const lastBoost = [...(activeServer.audit ?? [])].reverse().find((a) => a.action === "BOOST");
    const name = allUsers.find((u) => u.id === lastBoost?.actorId)?.displayName ?? "alguém";
    setBoostFx({ id: `${activeServer.id}-${Date.now()}`, name, prev: prev.level, lvl: cur.level });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeServer?.level, activeServer?.impulse, activeServer?.id]);

  useEffect(() => {
    if (activeServer && !serverChannels.some((c) => c.id === activeChannelId)) {
      setActiveChannelId(serverChannels.find((c) => c.type === "text")?.id ?? serverChannels[0]?.id ?? null);
    }
  }, [activeServer, serverChannels, activeChannelId]);

  // voz NÃO cai ao trocar de canal/servidor/DM — só sai pelo botão desconectar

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

  const handleCreateChannel = (name: string, type: Channel["type"]) => {
    if (!activeServer) return;
    const id = createChannel(activeServer.id, name, type);
    setActiveChannelId(id);
  };

  const handleLogout = () => {
    void api.logout();
    setToken(null);
    logout();
    router.replace("/auth");
  };

  const joinVoice = () => {
    if (activeChannel?.type === "voice" || activeChannel?.type === "stage") setVoiceChannelId(activeChannel.id);
  };

  const openDmView = () => {
    setView("dm");
  };

  const openServerView = (id: string) => {
    setView("server");
    setActiveServerId(id);
    setActiveChannelId(null);
  };

  const userBar = (
    <UserBar
      onOpenProfile={() => setShowProfile(true)}
      onOpenSettings={() => setModal("user")}
      onLogout={handleLogout}
      onOpenOwner={me?.isOwner ? () => setAdminModal("owner") : undefined}
      onOpenDev={me?.isDev ? () => setAdminModal("dev") : undefined}
      onOpenStore={() => setShowStore(true)}
    />
  );

  return (
    <main data-layout={layout} className="neon-bg animate-panel-in relative flex h-screen flex-col overflow-hidden">
      <div className="neon-grid pointer-events-none absolute inset-0 opacity-60" />
      <MatrixRain opacity={0.05} />
      <div className="scanlines pointer-events-none absolute inset-0 opacity-60" />
      <div className="crt-vignette pointer-events-none absolute inset-0" />

      {/* top bar */}
      <header className="relative z-10 flex h-12 shrink-0 items-center gap-3 border-b border-edge/60 bg-abyss/80 px-4 backdrop-blur">
        <button
          onClick={() => setChanOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge/70 bg-panel/60 text-ink-dim transition-colors hover:text-ink md:hidden"
          aria-label="Abrir canais"
        >
          <Menu size={18} />
        </button>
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
        />

        {view === "dm" ? (
          <>
            <div className={activeDm ? "hidden md:contents" : "contents"}>
              <ConversationList activeId={activeDmId} onOpen={setActiveDmId} footer={userBar} />
            </div>
            {activeDm ? (
              <ChatPanel
                key={activeDm.id}
                channel={{ id: activeDm.id, name: activeDm.name ?? "dm" }}
                dm={activeDm}
                onBack={() => setActiveDmId(null)}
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
            <div className="hidden md:contents">
            <ChannelSidebar
              server={activeServer}
              channels={serverChannels}
              activeChannelId={activeChannel?.id ?? null}
              onSelect={(id) => { setActiveChannelId(id); setChanOpen(false); }}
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
            </div>
            {chanOpen && (
              <div className="fixed inset-0 z-40 md:hidden">
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setChanOpen(false)} />
                <div className="absolute top-0 bottom-0 left-0 flex max-w-[85vw]">
                  <ChannelSidebar
                    server={activeServer}
                    channels={serverChannels}
                    activeChannelId={activeChannel?.id ?? null}
                    onSelect={(id) => { setActiveChannelId(id); setChanOpen(false); }}
                    onCreateChannel={() => { setChanOpen(false); setModal("channel"); }}
                    onOpenMembers={() => { setChanOpen(false); setShowMembers((v) => !v); }}
                    onOpenSettings={() => { setChanOpen(false); setModal("settings"); }}
                    isOwner={!!isOwner}
                    canManageChannels={canManageChannels}
                    onEditChannel={(ch) => { setChanOpen(false); setEditChannel(ch); }}
                    onDeleteChannel={(ch) => deleteChannel(ch.id)}
                    onCreateEvent={() => { setChanOpen(false); setModal("event"); }}
                    onToggleGoing={(eid) => toggleEventGoing(activeServer.id, eid)}
                    onDeleteEvent={(eid) => deleteEvent(activeServer.id, eid)}
                    canManageEvents={canManageEvents}
                    footer={userBar}
                  />
                </div>
              </div>
            )}
            {activeChannel ? (
              voiceFull ? null : activeChannel.type === "voice" || activeChannel.type === "stage" ? (
                <VoiceLobby channel={activeChannel} onJoin={joinVoice} />
              ) : (
                <ChatPanel
                  key={activeChannel.id}
                  channel={activeChannel}
                  server={activeServer}
                  onToggleMembers={() => setShowMembers((v) => !v)}
                  onBack={() => setChanOpen(true)}
                />
              )
            ) : (
              <div className="flex flex-1 items-center justify-center font-body text-ink-dim">
                selecione ou crie um canal
              </div>
            )}
            {showMembers && !voiceFull && <div className="hidden lg:contents"><MemberList server={activeServer} /></div>}
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <div className="font-display text-2xl font-black tracking-[0.3em] text-neon-cyan/60 uppercase">
              Nenhum grupo
            </div>
            <p className="max-w-xs text-center font-body text-sm text-ink-dim">
              Crie seu primeiro grupo ou entre em um com convite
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
              setView("server");
              setActiveServerId(voiceSrv.id);
              setActiveChannelId(voiceCh.id);
            }}
          />
        )}
      </div>

      {/* efeito de boost / level-up */}
      {boostFx && activeServer && (
        <BoostEffects
          eventId={boostFx.id}
          username={boostFx.name}
          serverName={activeServer.name}
          previousLevel={boostFx.prev}
          newLevel={boostFx.lvl}
          onDone={() => setBoostFx(null)}
        />
      )}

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
          onClose={() => setEditChannel(null)}
          onSave={(name, topic) => updateChannel(editChannel.id, { name, topic })}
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
            const channel = activeChannel?.type === "voice" || activeChannel?.type === "stage" ? activeChannel.name : "geral";
            createEvent(activeServer.id, { ...ev, datetime: new Date(ev.datetime).toISOString(), location: ev.location || channel });
          }}
        />
      )}
      {modal === "discover" && <DiscoverModal onClose={() => setModal(null)} />}
      {modal === "user" && <UserSettingsModal onClose={() => setModal(null)} />}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showStore && <StoreModal onClose={() => setShowStore(false)} />}
      {adminModal === "owner" && <OwnerPanelModal onClose={() => setAdminModal(null)} />}
      {adminModal === "dev" && <DevPanelModal onClose={() => setAdminModal(null)} />}
      <UserPreviewHost />
    </main>
  );
}

function VoiceLobby({ channel, onJoin }: { channel: Channel; onJoin: () => void }) {
  const users = useStore((s) => s.users);
  const occupants = useStore((s) => s.voicePresence[channel.id] ?? []);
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
          {channel.type === "stage" ? "Palco — entre para apresentar ou conversar." : "Canal de voz — entre para conversar e transmitir sua tela."}
        </p>
        {occupants.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {occupants.map((id) => {
              const u = users.find((x) => x.id === id);
              if (!u) return null;
              return (
                <span key={id} className="flex items-center gap-1 rounded-full border border-neon-purple/40 bg-neon-purple/10 px-2 py-0.5 font-body text-[11px] font-semibold text-neon-purple">
                  <span className="h-1.5 w-1.5 rounded-full bg-neon-lime" />
                  {u.displayName}
                </span>
              );
            })}
          </div>
        )}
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
