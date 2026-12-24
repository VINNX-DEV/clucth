"use client";

import { useEffect, useState } from "react";
import { useStore, publicId, isVipActive } from "@/lib/store";
import { BANNERS } from "@/lib/banners";
import { giftById } from "@/lib/gifts";
import { Avatar } from "./Avatar";
import { BadgeRow } from "./BadgeIcon";
import { RoleBadge } from "./RolesModal";
import { ServerTag } from "./ServerTag";
import { Bot, Check, Code2, Copy, Crown, Gem, MessageCircle, Rocket, UserPlus, Users, X, Zap } from "lucide-react";

export function openUserPreview(userId: string, serverId?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("cc:user-preview", { detail: { userId, serverId } }));
}

type Detail = { userId: string; serverId?: string };

const STATUSES: Record<string, { label: string; color: string }> = {
  online: { label: "Online", color: "#4ade80" },
  idle: { label: "Ausente", color: "#facc15" },
  dnd: { label: "Ocupado", color: "#ff4d5e" },
  offline: { label: "Offline", color: "#666666" },
};

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-edge/70 bg-abyss/50 px-3 py-2.5">
      <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">{label}</p>
      <p className="mt-0.5 font-display text-sm font-bold text-ink">{value}</p>
    </div>
  );
}

function PreviewCard({ userId, serverId, onClose }: { userId: string; serverId?: string; onClose: () => void }) {
  const users = useStore((s) => s.users);
  const servers = useStore((s) => s.servers);
  const sessionId = useStore((s) => s.sessionId);
  const friends = useStore((s) => s.friends);
  const friendRequests = useStore((s) => s.friendRequests);
  const openDm = useStore((s) => s.openDm);
  const sendFriendRequest = useStore((s) => s.sendFriendRequest);

  const u = users.find((x) => x.id === userId);
  const server = serverId ? servers.find((s) => s.id === serverId) ?? null : null;
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!u) return null;
  const isSelf = u.id === sessionId;
  const st = STATUSES[u.status] ?? STATUSES.offline;
  const myFriends = friends[sessionId ?? ""] ?? [];
  const isFriend = myFriends.includes(u.id) || (friends[u.id] ?? []).includes(sessionId ?? "");
  const reqSent = friendRequests.some((r) => r.fromId === sessionId && r.toId === u.id);
  const reqIncoming = friendRequests.some((r) => r.fromId === u.id && r.toId === sessionId);
  const bannerCss = !u.bannerUrl ? (BANNERS[u.banner ?? "void"]?.css ?? BANNERS.void.css) : undefined;
  const mutualServers = servers.filter((s) => s.memberIds.includes(u.id) && sessionId && s.memberIds.includes(sessionId)).length;
  const boosts = u.boosts?.length ?? 0;
  const gifts = (u.gifts ?? []).slice(0, 16);

  const badges: { icon: typeof Crown; label: string; color: string }[] = [
    ...(u.isOwner ? [{ icon: Crown, label: "Owner", color: "#f0f0f0" }] : []),
    ...(u.isDev ? [{ icon: Code2, label: "Dev", color: "#22d3ee" }] : []),
    ...(u.isBot ? [{ icon: Bot, label: "Bot", color: "#a78bfa" }] : []),
    ...(isVipActive(u) ? [{ icon: Gem, label: "VIP", color: "#facc15" }] : []),
    ...(boosts > 0 ? [{ icon: Rocket, label: "Impulsionador", color: "#fb923c" }] : []),
  ];

  const memberSince = u.createdAt
    ? new Date(u.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })
    : "—";

  const cardFx =
    u.cardStyle === "neon" ? "ring-1 ring-neon-cyan/60 shadow-[0_0_40px_#22d3ee33]" :
    u.cardStyle === "premium" ? "ring-1 ring-neon-amber/60 shadow-[0_0_40px_#facc1533]" :
    u.cardStyle === "minimal" ? "border border-edge/60" :
    u.cardStyle === "cyber" ? "ring-1 ring-neon-pink/60 shadow-[0_0_40px_#ff2bd633]" :
    u.cardStyle === "royal" ? "ring-1 ring-neon-purple/70 shadow-[0_0_40px_#a855f733]" :
    u.cardStyle === "dark" ? "border border-black/80 shadow-2xl" :
    u.cardStyle === "animated" ? "ring-1 ring-neon-pink/50 animate-pulse" : "";

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[5vh] backdrop-blur-sm" onClick={onClose}>
      <div className={`glass w-full max-w-3xl overflow-hidden rounded-2xl ${cardFx}`} onClick={(e) => e.stopPropagation()}>
        <div className="relative h-44 overflow-hidden sm:h-52">
          {u.bannerUrl ? (
            u.bannerUrl.startsWith("data:video") ? (
              <video src={u.bannerUrl} autoPlay muted loop playsInline className="h-full w-full object-cover" style={{ objectPosition: u.bannerPos ?? "50% 50%", transform: `scale(${u.bannerScale ?? 1})` }} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.bannerUrl} alt="banner" className="h-full w-full object-cover" style={{ objectPosition: u.bannerPos ?? "50% 50%", transform: `scale(${u.bannerScale ?? 1})` }} />
            )
          ) : (
            <div className="h-full w-full" style={{ background: bannerCss }} />
          )}
          {u.blurColor && <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: `radial-gradient(ellipse at 40% 100%, ${u.blurColor}66, transparent 70%)` }} />}
          <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/20 to-transparent" />
          <button onClick={onClose} className="absolute top-3 right-3 rounded-lg bg-black/45 p-2 text-ink-dim backdrop-blur transition-colors hover:text-neon-red" aria-label="Fechar perfil">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pb-6 sm:px-8">
          <div className="-mt-14 mb-4 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div
                className={`shrink-0 rounded-full border-4 border-panel bg-void p-1 ${u.iconEffect === "pulse" ? "animate-pulse" : u.iconEffect === "spin" ? "animate-spin" : ""}`}
                style={{
                  boxShadow:
                    u.iconEffect === "glow" || u.iconEffect === "pulse" || u.iconEffect === "spin"
                      ? `0 0 28px ${u.blurColor ?? "#22d3ee"}, 0 0 56px ${u.blurColor ?? "#22d3ee"}66`
                      : u.iconEffect === "rainbow" ? "0 0 24px #f472b6, 0 0 48px #22d3ee" : "0 8px 28px rgba(0,0,0,.45)",
                }}
              >
                <Avatar user={u} size={112} />
              </div>
              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  {server && (() => {
                    const re = server.roles.find((r) => r.emoji && (server.memberRoles[u.id] ?? []).includes(r.id))?.emoji;
                    return re ? <span className="text-xl leading-none">{re}</span> : null;
                  })()}
                  <h2 className="truncate font-display text-2xl font-black tracking-wide sm:text-3xl" style={{ color: u.color }}>{u.displayName}</h2>
                  {server && <ServerTag server={server} />}
                </div>
                <button
                  onClick={async () => { try { await navigator.clipboard.writeText(publicId(u)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }}
                  className="group mt-1 flex items-center gap-1.5 font-mono text-xs text-ink-dim transition-colors hover:text-neon-cyan"
                >
                  {publicId(u)}
                  {copied ? <Check size={12} className="text-neon-lime" /> : <Copy size={12} className="opacity-0 transition-opacity group-hover:opacity-100" />}
                </button>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-2 self-start rounded-full border border-edge bg-abyss/80 px-3 py-1.5 font-body text-[11px] font-bold tracking-widest uppercase backdrop-blur sm:self-end" style={{ color: st.color }}>
              <span className="h-2 w-2 rounded-full" style={{ background: st.color, boxShadow: `0 0 8px ${st.color}` }} />
              {st.label}
            </span>
          </div>

          {u.customStatus && (
            <p className="mb-4 rounded-xl border border-edge bg-abyss/50 px-4 py-2.5 font-body text-sm text-ink-dim italic">
              “{u.customStatus}”
            </p>
          )}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                <p className="mb-2 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Sobre</p>
                <p className="whitespace-pre-wrap font-body text-sm leading-relaxed text-ink/90">{u.bio || "Este usuário ainda não escreveu uma bio."}</p>
              </section>

              {server && (
                <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                  <p className="mb-2 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Cargos no servidor</p>
                  <RoleBadge server={server} userId={u.id} />
                </section>
              )}

              {u.tags.length > 0 && (
                <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                  <p className="mb-2 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Tags</p>
                  <BadgeRow tags={u.tags} createdAt={u.createdAt} size={16} />
                </section>
              )}

              {badges.length > 0 && (
                <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                  <p className="mb-2 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Insígnias</p>
                  <div className="flex flex-wrap gap-2">
                    {badges.map((b) => {
                      const Icon = b.icon;
                      return (
                        <span key={b.label} className="flex items-center gap-1.5 rounded-lg border border-edge bg-abyss/60 px-2.5 py-1.5">
                          <Icon size={13} style={{ color: b.color }} />
                          <span className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">{b.label}</span>
                        </span>
                      );
                    })}
                  </div>
                </section>
              )}

              {gifts.length > 0 && (
                <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                  <p className="mb-2 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Presentes ({u.gifts?.length ?? 0})</p>
                  <div className="flex flex-wrap gap-2">
                    {gifts.map((g) => {
                      const gift = giftById(g.giftId);
                      if (!gift) return null;
                      const from = users.find((x) => x.id === g.fromId);
                      const Icon = gift.icon;
                      const animated = "animated" in gift && gift.animated;
                      return (
                        <span key={g.id} title={`${gift.name} de ${from?.displayName ?? "?"}`} className={`flex items-center gap-1.5 rounded-lg border border-edge bg-abyss/60 px-2.5 py-1.5 ${animated ? "animate-pulse" : ""}`}>
                          <Icon size={13} style={{ color: gift.color }} />
                          <span className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">{gift.name}</span>
                        </span>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            <div className="space-y-4">
              <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                <p className="mb-3 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Informações</p>
                <div className="grid grid-cols-2 gap-2">
                  <Stat label="Impulso" value={u.impulse ?? 0} />
                  <Stat label="Boosts" value={boosts} />
                  <Stat label="Servidores em comum" value={mutualServers} />
                  <Stat label="Presentes" value={u.gifts?.length ?? 0} />
                </div>
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-edge/50 bg-black/20 px-3 py-2 font-body text-xs text-ink-dim">
                  <Users size={13} className="shrink-0 text-neon-cyan" />
                  <span>Membro desde <span className="text-ink">{memberSince}</span></span>
                </div>
              </section>

              {!isSelf && (
                <section className="rounded-xl border border-edge/70 bg-abyss/30 p-4">
                  <p className="mb-3 font-body text-[10px] font-bold tracking-[0.2em] text-ink-dim uppercase">Ações</p>
                  <div className="grid gap-2">
                    <button onClick={() => { openDm(u.id); onClose(); }} className="btn-neon flex items-center justify-center gap-2 rounded-xl py-3 font-display text-[11px] font-bold tracking-widest uppercase">
                      <MessageCircle size={14} /> Enviar mensagem
                    </button>
                    {isFriend ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-neon-lime/40 bg-neon-lime/10 py-3 font-display text-[11px] font-bold tracking-widest text-neon-lime uppercase">
                        <Check size={14} /> Amigos
                      </div>
                    ) : reqSent ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-edge bg-abyss/60 py-3 font-display text-[11px] font-bold tracking-widest text-ink-dim uppercase">Pedido enviado</div>
                    ) : reqIncoming ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-neon-cyan/40 bg-neon-cyan/10 py-3 font-display text-[11px] font-bold tracking-widest text-neon-cyan uppercase">
                        <UserPlus size={14} /> Ele(a) te adicionou
                      </div>
                    ) : (
                      <button
                        onClick={() => { const err = sendFriendRequest(`${u.username}#${u.tag ?? "0000"}`); setNote(err ?? "Solicitação enviada ✓"); }}
                        className="btn-ghost flex items-center justify-center gap-2 rounded-xl border border-neon-purple/40 py-3 font-display text-[11px] font-bold tracking-widest text-neon-purple uppercase transition-colors hover:bg-neon-purple/10"
                      >
                        <UserPlus size={14} /> Adicionar amigo
                      </button>
                    )}
                  </div>
                  {note && <p className="mt-2 font-body text-xs text-neon-cyan">{note}</p>}
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UserPreviewHost() {
  const [detail, setDetail] = useState<Detail | null>(null);

  useEffect(() => {
    const fn = (e: Event) => setDetail((e as CustomEvent<Detail>).detail);
    const onMention = (e: Event) => {
      const uname = String((e as CustomEvent<string>).detail ?? "").toLowerCase();
      const u = useStore.getState().users.find((x) => x.username.toLowerCase() === uname);
      if (u) setDetail({ userId: u.id });
    };
    window.addEventListener("cc:user-preview", fn);
    window.addEventListener("cc:mention", onMention);
    return () => {
      window.removeEventListener("cc:user-preview", fn);
      window.removeEventListener("cc:mention", onMention);
    };
  }, []);

  if (!detail) return null;
  return <PreviewCard userId={detail.userId} serverId={detail.serverId} onClose={() => setDetail(null)} />;
}
