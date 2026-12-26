"use client";

import { useEffect, useRef, useState } from "react";
import { MicOff, Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { sfx } from "@/lib/sounds";
import { Markdown } from "@/lib/markdown";
import { SHARE_QUALITIES, VoiceSession, type RemoteMedia, type ShareQuality } from "@/lib/voice";
import type { Channel, Server } from "@/lib/types";
import { canModerate, hasPerm } from "@/lib/core";
import { Avatar } from "./Avatar";

function Icon({ src, size = 20, className = "" }: { src: string; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/icons/${src}.png`} width={size} height={size} alt="" draggable={false} className={className} />
  );
}

interface VoicePanelProps {
  channel: Channel;
  server: Server;
  onLeave: () => void;
  mini?: boolean; // barra flutuante quando o usuÃ¡rio navega para outro canal
  onJump?: () => void; // volta para o canal de voz
}

export default function VoicePanel({
  channel,
  server,
  onLeave,
  mini = false,
  onJump,
}: VoicePanelProps) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const kickMember = useStore((s) => s.kickMember);
  const banMember = useStore((s) => s.banMember);
  const toggleMemberRole = useStore((s) => s.toggleMemberRole);
  const channels = useStore((s) => s.channels);
  const myRoleIds = (server.memberRoles?.[sessionId ?? ""] ?? []) as string[];
  const canManage = !!sessionId && (server.ownerId === sessionId || hasPerm(server, sessionId, "manageRoles") || hasPerm(server, sessionId, "kick") || hasPerm(server, sessionId, "ban"));
  const canKick = !!sessionId && (server.ownerId === sessionId || hasPerm(server, sessionId, "kick"));
  const canBan = !!sessionId && (server.ownerId === sessionId || hasPerm(server, sessionId, "ban"));
  const canMove = !!sessionId && (server.ownerId === sessionId || hasPerm(server, sessionId, "manageChannels"));

  const play = (fn: () => void) => { if (settings.sounds) fn(); };

  const [peers, setPeers] = useState<string[]>([]);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem("vc-muted") === "1"; } catch { return false; } });
  const [deafened, setDeafened] = useState(() => { try { return localStorage.getItem("vc-deafened") === "1"; } catch { return false; } });
  const [camOn, setCamOn] = useState(false);
  const [localCam, setLocalCam] = useState<MediaStream | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareQ, setShareQ] = useState<ShareQuality | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [mediaStates, setMediaStates] = useState<Record<string, { cam: boolean; screen: boolean }>>({});
  const [mainScreen, setMainScreen] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<Record<string, string | null>>({});
  const [compatMode, setCompatMode] = useState<Record<string, boolean>>({});
  const setVoicePresenceAll = useStore((s) => s.setVoicePresenceAll);
  const setMyVoiceState = useStore((s) => s.setMyVoiceState);
  const [remoteMedia, setRemoteMedia] = useState<Record<string, RemoteMedia>>({});
  const [error, setError] = useState<string | null>(null);
  const [userMenu, setUserMenu] = useState<string | null>(null);
  const engineRef = useRef<VoiceSession | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const camVideoRef = useRef<HTMLVideoElement>(null);
  const screenRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const camRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const prevPeers = useRef<Set<string> | null>(null);

  const allIds = [sessionId!, ...peers.filter((id) => id !== sessionId)];

  useEffect(() => {
    let dead = false;
    const playNow = (fn: () => void) => { if (useStore.getState().settings.sounds) fn(); };
    const engine = new VoiceSession(
      {
        onPeers: (ids) => {
          if (dead) return;
          setPeers(ids);
          const prev = prevPeers.current;
          if (prev) {
            const pack = useStore.getState().settings.voiceSound;
            for (const id of ids) if (!prev.has(id)) playNow(() => sfx.voicePack(pack, true));
            for (const id of prev) if (!ids.includes(id)) playNow(() => sfx.voicePack(pack, false));
          }
          prevPeers.current = new Set(ids);
        },
        onRemoteMedia: (userId, media) => {
          if (dead) return;
          setRemoteMedia((m) => {
            const next = { ...m };
            if (media && (media.cam || media.screen)) next[userId] = media;
            else delete next[userId];
            return next;
          });
        },
        onMediaState: (userId, kind, on) => {
          if (dead) return;
          setMediaStates((m) => ({
            ...m,
            [userId]: { cam: kind === "cam" ? on : m[userId]?.cam ?? false, screen: kind === "screen" ? on : m[userId]?.screen ?? false },
          }));
        },
        onLevels: (lv) => { if (!dead) setLevels(lv); },
        onPresence: (rooms) => { if (!dead) setVoicePresenceAll(rooms); },
        onError: (m) => { if (!dead) setError(m); },
      },
      () => useStore.getState().settings,
      sessionId!
    );
    engineRef.current = engine;
    engine
      .join(channel.id)
      .then(() => {
        if (dead) return;
        engine.setMuted(muted);
        (engine as any).setDeafened?.(deafened);
        playNow(() => sfx.voicePack(useStore.getState().settings.voiceSound, true));
      })
      .catch((e) => { if (!dead) setError(e?.message ?? "falha ao entrar no voz"); });
    return () => {
      dead = true;
      playNow(() => sfx.voicePack(useStore.getState().settings.voiceSound, false));
      engine.leave();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel.id]);

  // stream local de tela no preview
  useEffect(() => {
    const eng = engineRef.current;
    const stream = eng?.isSharing ? eng.screenStream : null;
    if (localVideoRef.current && stream) localVideoRef.current.srcObject = stream;
  }, [sharing, shareQ]);

  // stream local de cÃ¢mera no preview do prÃ³prio card
  useEffect(() => {
    if (camVideoRef.current) camVideoRef.current.srcObject = localCam;
  }, [localCam]);

  // streams remotos nos <video>
  useEffect(() => {
    for (const [uid, media] of Object.entries(remoteMedia)) {
      const camEl = camRefs.current[uid];
      if (camEl && media.cam && camEl.srcObject !== media.cam) camEl.srcObject = media.cam;
      const scrEl = screenRefs.current[uid];
      if (scrEl && media.screen && scrEl.srcObject !== media.screen) scrEl.srcObject = media.screen;
    }
  }, [remoteMedia, mainScreen]);

  useEffect(() => { try { localStorage.setItem("vc-muted", muted ? "1" : "0"); } catch {} setMyVoiceState(muted, deafened); }, [muted, deafened, setMyVoiceState]);
  useEffect(() => { engineRef.current?.setMuted(muted); }, [muted]);
  useEffect(() => { (engineRef.current as any)?.setDeafened?.(deafened); }, [deafened]);

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      if (!next) setDeafened(false);
      engineRef.current?.setMuted(next);
      play(() => sfx.mute(!next));
      return next;
    });
  };

  const toggleDeafen = () => {
    setDeafened((d) => {
      const next = !d;
      if (next) {
        setMuted(true);
        engineRef.current?.setMuted(true);
      }
      (engineRef.current as any)?.setDeafened?.(next);
      return next;
    });
  };

  const toggleCamera = async () => {
    const eng = engineRef.current;
    if (!eng) return;
    if (camOn) {
      await eng.stopCamera();
      setCamOn(false);
      setLocalCam(null);
      play(sfx.cameraOff);
    } else {
      try {
        await eng.startCamera();
        setCamOn(true);
        setLocalCam(eng.localCamStream ?? null);
        play(sfx.cameraOn);
      } catch {
        setError("permissÃ£o de cÃ¢mera negada");
      }
    }
  };

  const startShare = async (q: ShareQuality) => {
    setPickerOpen(false);
    try {
      await engineRef.current?.startShare(q);
      setSharing(true);
      setShareQ(q);
      play(sfx.shareStart);
    } catch {
      /* usuÃ¡rio cancelou o seletor de tela */
    }
  };

  const stopShare = async () => {
    await engineRef.current?.stopShare();
    setSharing(false);
    setShareQ(null);
    play(sfx.shareStop);
  };

  const lvl = (id: string) => levels[id] ?? 0;
  const speaking = (id: string) => (id === sessionId && (muted || deafened)) ? false : lvl(id) > 0.08;
  const mediaOf = (uid: string) => remoteMedia[uid];
  const stateOf = (uid: string) => mediaStates[uid] ?? { cam: false, screen: false };

  const ctrlBtn = (active: boolean, activeCls: string) =>
    `flex h-12 w-12 items-center justify-center rounded-full border transition-all ${
      active ? activeCls : "border-edge bg-abyss/70 text-ink hover:border-neon-cyan/50 hover:text-neon-cyan"
    }`;

  useEffect(() => {
    const ids = allIds.filter((uid) => uid !== sessionId && (mediaOf(uid)?.screen || stateOf(uid).screen));
    if (ids.length === 0) { if (mainScreen) setMainScreen(null); return; }
    if (!mainScreen || !ids.includes(mainScreen)) setMainScreen(ids[ids.length - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteMedia, mediaStates, sessionId, peers.join(",")]);

  return (
    <section className="relative flex min-w-0 flex-1 bg-void/40">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-edge/60 bg-panel/60 px-5 py-3 backdrop-blur">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neon-purple/15 text-neon-purple">
            <Icon src="voice_channel" size={16} />
          </span>
          <span className="font-display text-sm font-bold tracking-wider text-neon-purple uppercase">
            {channel.name}
          </span>
          <div className="mx-2 h-5 w-px bg-edge" />
          <span className="hidden font-body text-xs text-ink-dim sm:block">
            voz real â€¢ {allIds.length} conectado{allIds.length > 1 ? "s" : ""}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setChatOpen((o) => !o)}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all ${
                chatOpen
                  ? "border-neon-cyan/60 bg-neon-cyan/15"
                  : "border-edge bg-abyss/60 text-ink-dim hover:border-neon-cyan/50 hover:text-neon-cyan"
              }`}
              title="Chat do canal de voz"
            >
              <Icon src="messages" size={15} />
            </button>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 animate-pulse-glow rounded-full bg-neon-lime shadow-[0_0_8px_#e8e8e8]" />
              <span className="font-body text-[11px] tracking-widest text-neon-lime uppercase">live</span>
            </span>
          </div>
        </header>

        {error && (
          <div className="border-b border-neon-red/40 bg-neon-red/10 px-5 py-2 font-body text-xs text-neon-red">
            {error} â€” verifique as permissÃµes de microfone/cÃ¢mera do navegador
          </div>
        )}

        {(() => {
          const screenIds = allIds.filter((uid) => uid !== sessionId && (mediaOf(uid)?.screen || stateOf(uid).screen));
          const mainId = mainScreen && screenIds.includes(mainScreen) ? mainScreen : (screenIds[0] ?? null);
          const mainUser = mainId ? users.find((x) => x.id === mainId) : null;
          const hasScreen = !!mainId;

          const stage = hasScreen && mainId ? (
            <div className="flex min-h-0 flex-1 flex-col bg-black">
              <div className="group relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black">
                <video
                  ref={(el) => { screenRefs.current[mainId] = el; }}
                  autoPlay
                  playsInline
                  className="h-full max-h-full w-full object-contain"
                  onLoadedData={() => setVideoError((m) => ({ ...m, [mainId]: null }))}
                  onError={() => setVideoError((m) => ({ ...m, [mainId]: "Seu dispositivo n?o conseguiu reproduzir este v?deo nessa qualidade." }))}
                />
                {videoError[mainId] && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/85 p-4">
                    <div className="max-w-sm rounded-xl border border-neon-amber/40 bg-panel/95 p-4 text-center">
                      <p className="font-display text-[11px] font-bold tracking-widest text-neon-amber uppercase">V?deo incompat?vel</p>
                      <p className="mt-2 font-body text-xs text-ink-dim">{videoError[mainId]}</p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2">
                        <button
                          onClick={() => {
                            const el = screenRefs.current[mainId];
                            const s = mediaOf(mainId)?.screen ?? null;
                            if (el && s) { el.srcObject = s; void el.play().catch(() => {}); }
                            setVideoError((m) => ({ ...m, [mainId]: null }));
                            setCompatMode((m) => ({ ...m, [mainId]: true }));
                          }}
                          className="rounded-lg border border-neon-cyan/60 bg-neon-cyan/10 px-3 py-2 font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase"
                        >
                          Tentar modo compat?vel
                        </button>
                        <button onClick={() => { const el = screenRefs.current[mainId]; if (el) void el.play().catch(() => {}); }} className="rounded-lg border border-edge px-3 py-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Tentar novamente</button>
                      </div>
                    </div>
                  </div>
                )}
                <div className="absolute top-2 left-2 flex items-center gap-2 rounded-lg bg-black/70 px-2.5 py-1.5">
                  <Icon src="screen_share" size={13} className="opacity-90" />
                  <span className="font-body text-xs text-white/95">{mainUser?.displayName ?? "tela"}</span>
                  <span className="rounded bg-neon-pink/20 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-widest text-neon-pink uppercase">ao vivo</span>
                </div>
                <button
                  onClick={() => {
                    const el = screenRefs.current[mainId];
                    const container = el?.parentElement;
                    if (!container) return;
                    if (document.fullscreenElement) void document.exitFullscreen();
                    else void ((container as any).requestFullscreen?.() ?? (el as any).requestFullscreen?.());
                  }}
                  className="absolute top-2 right-2 rounded-lg border border-white/25 bg-black/75 px-3 py-2 font-body text-[11px] font-bold text-white shadow-lg transition hover:bg-black"
                  title="Tela cheia"
                >
                  ? Tela cheia
                </button>
              </div>
              {screenIds.length > 1 && (
                <div className="flex gap-2 overflow-x-auto border-t border-edge/40 bg-abyss/70 p-2">
                  {screenIds.map((sid) => {
                    const su = users.find((x) => x.id === sid);
                    return (
                      <button key={sid} onClick={() => setMainScreen(sid)} className={`relative w-40 shrink-0 overflow-hidden rounded-xl border transition-all ${sid === mainId ? "border-neon-pink glow-pink" : "border-edge hover:border-neon-pink/50"}`}>
                        <video ref={(el) => { if (sid !== mainId) screenRefs.current[sid] = el; }} autoPlay playsInline className="aspect-video w-full bg-black object-contain" />
                        <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 font-body text-[9px] text-white/80">{su?.displayName ?? "tela"}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null;

          const participants = (
            <div className={hasScreen ? "border-t border-edge/60 bg-panel/40 p-3" : "p-6"}>
              <p className={`font-body text-xs tracking-[0.25em] text-ink-dim uppercase ${hasScreen ? "mb-2" : "mb-5"}`}>Conectados</p>
              <div className={hasScreen ? "flex gap-3 overflow-x-auto pb-1" : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"}>
            {allIds.map((uid) => {
              const u = users.find((x) => x.id === uid);
              if (!u) return null;
              const isMe = uid === sessionId;
              const spk = speaking(uid);
              const media = mediaOf(uid);
              const st = stateOf(uid);
              const camStream = isMe ? localCam : media?.cam ?? null;
              const screen = !isMe ? media?.screen ?? null : null;
              const hasCam = isMe ? camOn : !!camStream || st.cam;
              const peerScreen = !isMe && (!!screen || st.screen);
              return (
                <div key={uid} className="space-y-2" onContextMenu={(e) => { e.preventDefault(); setUserMenu((v) => v === uid ? null : uid); }}>
                  <div
                    onClick={() => setUserMenu((v) => v === uid ? null : uid)}
                    className={`glass relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl p-4 transition-all ${
                      spk ? "border-neon-lime/60 glow-cyan" : ""
                    }`}
                  >
                    {userMenu === uid && !isMe && (
                      <div className="absolute left-1/2 top-2 z-30 w-56 -translate-x-1/2 rounded-xl border border-edge bg-panel p-1.5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <p className="px-2 py-1 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">{u.displayName}</p>
                        {canManage && server.roles.filter((r) => r.id !== "everyone").slice(0,4).map((r) => (
                          <button key={r.id} onClick={() => { toggleMemberRole(server.id, uid, r.id); setUserMenu(null); }} className="w-full rounded-lg px-2 py-1.5 text-left font-body text-xs text-ink hover:bg-panel-2">Cargo: {r.name}</button>
                        ))}
                        {canManage && <div className="my-1 h-px bg-edge/60" />}
                        {canMove && channels.filter((c) => c.serverId === server.id && c.type === "voice" && c.id !== channel.id).slice(0,4).map((c) => (
                          <button key={c.id} onClick={() => { setUserMenu(null); /* mover: apenas navegação/aviso */ alert(`Peça para ${u.displayName} entrar em ${c.name} (mover remoto requer sinalização).`); }} className="w-full rounded-lg px-2 py-1.5 text-left font-body text-xs text-ink hover:bg-panel-2">Mover para #{c.name}</button>
                        ))}
                        {canKick && <button onClick={() => { if (confirm(`Expulsar ${u.displayName}?`)) { kickMember(server.id, uid); setUserMenu(null); } }} className="w-full rounded-lg px-2 py-1.5 text-left font-body text-xs text-neon-red hover:bg-neon-red/10">Expulsar do servidor</button>}
                        {canBan && <button onClick={() => { if (confirm(`Banir ${u.displayName}?`)) { banMember(server.id, uid); setUserMenu(null); } }} className="w-full rounded-lg px-2 py-1.5 text-left font-body text-xs text-neon-red hover:bg-neon-red/10">Banir do servidor</button>}
                        <button onClick={() => setUserMenu(null)} className="w-full rounded-lg px-2 py-1.5 text-left font-body text-xs text-ink-dim hover:bg-panel-2">Fechar</button>
                      </div>
                    )}
                    {hasCam && camStream ? (
                      <div className="relative w-full overflow-hidden rounded-xl">
                        <video
                          ref={isMe ? camVideoRef : (el) => { camRefs.current[uid] = el; }}
                          autoPlay
                          muted={isMe}
                          playsInline
                          className="aspect-video w-full bg-black object-cover"
                        />
                        <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5">
                          <Icon src="camera" size={11} className="opacity-80" />
                          <span className="font-body text-[9px] text-white/80">{u.displayName}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        <Avatar user={u} size={56} />
                        {spk && (
                          <span className="absolute inset-0 animate-ping rounded-full border-2 border-neon-lime/50" />
                        )}
                      </div>
                    )}
                    {!(hasCam && camStream) && (
                      <p className="font-display text-xs font-bold tracking-wide" style={{ color: u.color }}>
                        {u.displayName}
                        {isMe && " (vocÃª)"}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      {isMe && muted ? (
                        <span className="inline-flex items-center gap-1 font-body text-[10px] text-neon-red"><MicOff size={10} /> mudo</span>
                      ) : spk ? (
                        <span className="flex items-end gap-0.5">
                          {[0, 1, 2].map((i) => (
                            <span
                              key={i}
                              className="w-1 animate-pulse rounded-full bg-neon-lime"
                              style={{ height: `${6 + lvl(uid) * 40 + i * 2}px` }}
                            />
                          ))}
                        </span>
                      ) : (
                        <span className="font-body text-[10px] text-ink-dim/50">em silÃªncio</span>
                      )}
                      {hasCam && (
                        <Icon src="camera" size={12} className="opacity-70" />
                      )}
                      {peerScreen && (
                        <Icon src="screen_share" size={12} className="opacity-70" />
                      )}
                    </div>
                    {isMe && (
                      <div className="h-1 w-full overflow-hidden rounded-full bg-edge/60">
                        <div
                          className="h-full rounded-full bg-neon-lime transition-all duration-150"
                          style={{ width: `${lvl(uid) * 100}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
          );

          return hasScreen ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {stage}
              {participants}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {participants}
            </div>
          );
        })()}

        {/* controle de voz */}
        <div className="relative flex items-center justify-center gap-3 border-t border-edge/60 bg-panel/60 px-4 py-4 backdrop-blur">
          <button
            onClick={toggleMute}
            className={ctrlBtn(muted, "border-neon-red/60 bg-neon-red/15 text-neon-red")}
            title={muted ? "Desmutar" : "Mutar"}
          >
            {muted ? <Icon src="microphone_muted" /> : <Icon src="microphone" />}
          </button>

          <button
            onClick={() => void toggleCamera()}
            className={ctrlBtn(camOn, "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan glow-cyan")}
            title={camOn ? "Desligar cÃ¢mera" : "Ligar cÃ¢mera"}
          >
            {camOn ? <Icon src="camera" className="brightness-0 invert" /> : <Icon src="camera_disabled" />}
          </button>

          <div className="relative">
            <button
              onClick={() => setPickerOpen((o) => !o)}
              className={ctrlBtn(sharing, "border-neon-pink bg-neon-pink/20 text-neon-pink glow-pink")}
              title="Transmitir tela"
            >
              <Icon src="screen_share" />
            </button>
            {pickerOpen && (
              <div className="absolute bottom-16 left-1/2 z-30 w-44 -translate-x-1/2 rounded-xl border border-edge bg-panel p-1.5 shadow-2xl">
                <p className="px-2 pt-1 pb-1.5 font-body text-[9px] font-bold tracking-widest text-ink-dim uppercase">
                  qualidade da transmissÃ£o
                </p>
                {SHARE_QUALITIES.map((q) => (
                  <button
                    key={q.key}
                    onClick={() => void startShare(q)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 font-body text-[11px] text-ink-dim transition-colors hover:bg-neon-pink/10 hover:text-ink"
                  >
                    {q.label}
                    <Icon src="share_window" size={12} className="opacity-60" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* configuraÃ§Ãµes de voz â€” dentro do canal, apÃ³s o Ã­cone da cÃ¢mera */}
          <div className="relative">
            <button
              onClick={() => setSettingsOpen((o) => !o)}
              className={ctrlBtn(settingsOpen, "border-neon-purple/60 bg-neon-purple/15 text-neon-purple")}
              title="ConfiguraÃ§Ãµes de voz"
            >
              <Icon src="voice_settings" />
            </button>
            {settingsOpen && (
              <div className="absolute bottom-16 left-1/2 z-30 w-60 -translate-x-1/2 rounded-xl border border-edge bg-panel p-3 shadow-2xl">
                <p className="mb-2 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                  configuraÃ§Ãµes de voz
                </p>
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-body text-[11px] text-ink-dim">Sensibilidade do mic</span>
                  <span className="font-mono text-[10px] text-neon-cyan">
                    {Math.round(settings.micSensitivity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={Math.round(settings.micSensitivity * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value) / 100;
                    updateSettings({ micSensitivity: v });
                    engineRef.current?.setSensitivity(v);
                  }}
                  className="mb-2 w-full accent-neon-cyan"
                />
                {(
                  [
                    ["noiseSuppression", "SupressÃ£o de ruÃ­do", "noise_suppression"],
                    ["echoCancellation", "Cancelamento de eco", "audio_output"],
                    ["autoGainControl", "Ganho automÃ¡tico", "connection_quality"],
                  ] as const
                ).map(([key, label, icon]) => (
                  <button
                    key={key}
                    onClick={() => updateSettings({ [key]: !settings[key] })}
                    className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-white/5"
                  >
                    <Icon src={icon} size={14} className="shrink-0 opacity-70" />
                    <span className="flex-1 font-body text-[11px] text-ink-dim">{label}</span>
                    <span
                      className={`h-4 w-7 rounded-full p-0.5 transition-colors ${
                        settings[key] ? "bg-neon-cyan/60" : "bg-edge"
                      }`}
                    >
                      <span
                        className={`block h-3 w-3 rounded-full bg-white transition-transform ${
                          settings[key] ? "translate-x-3" : ""
                        }`}
                      />
                    </span>
                  </button>
                ))}
                <p className="mt-2 font-body text-[9px] leading-snug text-ink-dim/60">
                  as opÃ§Ãµes de processamento valem pro prÃ³ximo canal de voz que vocÃª entrar
                </p>
              </div>
            )}
          </div>

          <button
            onClick={onLeave}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-neon-red/60 bg-neon-red/15 text-neon-red transition-all hover:bg-neon-red/30"
            title="Sair do canal"
          >
            <Icon src="disconnect" />
          </button>
        </div>
      </div>

      {/* mini chat do canal de voz */}
      {chatOpen && <VoiceChat channelId={channel.id} />}

      {/* overlay de transmissÃ£o */}
      {sharing && (
        <div className="absolute right-6 bottom-24 z-20 w-72 overflow-hidden rounded-xl border border-neon-pink/50 glow-pink">
          <div className="flex items-center justify-between bg-panel px-3 py-1.5">
            <span className="flex items-center gap-1.5 font-body text-[10px] font-bold tracking-widest text-neon-pink uppercase">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon-pink" />
              VocÃª estÃ¡ transmitindo{shareQ ? ` Â· ${shareQ.label}` : ""}
            </span>
            <button
              onClick={() => void stopShare()}
              className="font-body text-[10px] text-ink-dim hover:text-neon-red"
            >
              parar
            </button>
          </div>
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="aspect-video w-full bg-black object-contain"
          />
        </div>
      )}
    </section>
  );
}

/* ---------------- mini chat ---------------- */

const EMPTY_MSGS: never[] = [];

function VoiceChat({ channelId }: { channelId: string }) {
  const msgs = useStore((s) => s.messages[channelId]);
  const messages = msgs ?? EMPTY_MSGS;
  const users = useStore((s) => s.users);
  const sessionId = useStore((s) => s.sessionId);
  const sendMessage = useStore((s) => s.sendMessage);
  const soundsOn = useStore((s) => s.settings.sounds);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef<string | null>(null);

  // som quando chega mensagem de outra pessoa
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last) return;
    if (lastIdRef.current === null) {
      lastIdRef.current = last.id;
      return;
    }
    if (last.id !== lastIdRef.current) {
      lastIdRef.current = last.id;
      if (last.authorId !== sessionId && soundsOn) sfx.message();
    }
  }, [messages, sessionId, soundsOn]);

  // scroll pro fim ao chegar mensagem
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, channelId]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    sendMessage(channelId, text);
    setDraft("");
  };

  const list = messages.slice(-100);

  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-edge/60 bg-panel/40 backdrop-blur">
      <div className="flex items-center gap-2 border-b border-edge/60 px-3 py-2.5">
        <Icon src="messages" size={14} className="opacity-70" />
        <span className="font-display text-[11px] font-bold tracking-[0.2em] text-ink-dim uppercase">
          chat do canal
        </span>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto px-3 py-2">
        {list.length === 0 && (
          <p className="mt-6 text-center font-body text-[11px] text-ink-dim/60">
            nenhuma mensagem ainda â€” fale com quem estÃ¡ na chamada
          </p>
        )}
        {list.map((m) => {
          const author = users.find((u) => u.id === m.authorId);
          if (m.system || !author) {
            return (
              <p key={m.id} className="text-center font-body text-[10px] italic text-ink-dim/70">
                {m.content}
              </p>
            );
          }
          return (
            <div key={m.id} className="group flex gap-2">
              <Avatar user={author} size={24} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="truncate font-display text-[11px] font-bold" style={{ color: author.color }}>
                    {author.displayName}
                  </span>
                  <span className="font-body text-[9px] text-ink-dim/50">
                    {new Date(m.ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div className="font-body text-xs break-words text-ink/90">
                  <Markdown text={m.content} />
                  {m.attachments.length > 0 && (
                    <span className="mt-0.5 block font-body text-[10px] text-ink-dim">
                      [{m.attachments.length} anexo{m.attachments.length > 1 ? "s" : ""}]
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-edge/60 p-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-edge bg-abyss/60 px-2 py-1.5 focus-within:border-neon-cyan/50">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") send(); }}
            placeholder="mensagem no canal de voz..."
            className="min-w-0 flex-1 bg-transparent font-body text-xs text-ink outline-none placeholder:text-ink-dim/50"
            maxLength={2000}
          />
          <button
            onClick={send}
            disabled={!draft.trim()}
            className="text-neon-cyan transition-opacity disabled:opacity-30"
            title="Enviar"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}

