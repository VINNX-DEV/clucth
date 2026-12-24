"use client";

import { useEffect, useState } from "react";
import { useStore, publicId, isVipActive } from "@/lib/store";
import { BANNERS } from "@/lib/banners";
import { giftById } from "@/lib/gifts";
import { Avatar } from "./Avatar";
import { BadgeRow } from "./BadgeIcon";
import { RoleBadge } from "./RolesModal";
import { ServerTag } from "./ServerTag";
import {
  Bot, Check, Code2, Copy, Crown, Gem, MessageCircle, Rocket, UserPlus, X, Zap,
} from "lucide-react";
import type { Server } from "@/lib/types";

/* Abre a prévia de perfil de qualquer usuário — funciona de qualquer lugar
   (member list, mensagens, DM) sem prop drilling. */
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
  const bannerCss = u.bannerUrl
    ? u.bannerUrl.startsWith("data:video")
      ? undefined
      : `url(${u.bannerUrl}) center/cover`
    : BANNERS[u.banner ?? "void"]?.css;

  const badges: { icon: typeof Crown; label: string; color: string }[] = [
    ...(u.isOwner ? [{ icon: Crown, label: "Owner", color: "#f0f0f0" }] : []),
    ...(u.isDev ? [{ icon: Code2, label: "Dev", color: "#22d3ee" }] : []),
    ...(u.isBot ? [{ icon: Bot, label: "Bot", color: "#a78bfa" }] : []),
    ...(isVipActive(u) ? [{ icon: Gem, label: "VIP", color: "#facc15" }] : []),
    ...((u.boosts?.length ?? 0) > 0 ? [{ icon: Rocket, label: "Impulsionador", color: "#fb923c" }] : []),
  ];

  const memberSince = u.createdAt
    ? new Date(u.createdAt).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    : null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/60 p-4 pt-[8vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`glass w-full max-w-sm overflow-hidden rounded-2xl ${
          u.cardStyle === "neon" ? "ring-1 ring-neon-cyan/60 shadow-[0_0_30px_#22d3ee44]"
          : u.cardStyle === "premium" ? "ring-1 ring-neon-amber/60 shadow-[0_0_30px_#facc1544]"
          : u.cardStyle === "minimal" ? "border border-edge/60"
          : u.cardStyle === "cyber" ? "ring-1 ring-neon-pink/60 shadow-[0_0_30px_#ff2bd644]"
          : u.cardStyle === "royal" ? "ring-1 ring-neon-purple/70 shadow-[0_0_30px_#a855f744]"
          : u.cardStyle === "dark" ? "border border-black/80 shadow-2xl"
          : u.cardStyle === "animated" ? "ring-1 ring-neon-pink/50 animate-pulse"
          : ""
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* banner */}
        <div className="relative h-28" style={bannerCss ? { background: bannerCss } : { background: "linear-gradient(120deg,#111,#1c1c1c)" }}>
          {u.bannerUrl?.startsWith("data:video") && (
            <video src={u.bannerUrl} autoPlay muted loop playsInline className="h-full w-full object-cover" />
          )}
          {u.blurColor && (
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{ background: `radial-gradient(ellipse at 50% 100%, ${u.blurColor}55, transparent 70%)` }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-2 right-2 rounded-lg bg-black/40 p-1.5 text-ink-dim backdrop-blur transition-colors hover:text-neon-red"
          >
            <X size={14} />
          </button>
        </div>

        <div className="relative px-5 pb-5">
          {/* avatar + status */}
          <div className="-mt-9 mb-2 flex items-end justify-between">
            <div
              className={`rounded-full border-4 border-panel bg-void p-0.5 ${
                u.iconEffect === "pulse" ? "animate-pulse" : u.iconEffect === "spin" ? "animate-spin" : ""
              }`}
              style={{
                boxShadow:
                  u.iconEffect === "glow" || u.iconEffect === "pulse" || u.iconEffect === "spin"
                    ? `0 0 20px ${u.blurColor ?? "#22d3ee"}, 0 0 40px ${u.blurColor ?? "#22d3ee"}66`
                    : u.iconEffect === "rainbow"
                      ? "0 0 20px #f472b6, 0 0 40px #22d3ee"
                      : undefined,
              }}
            >
              <Avatar user={u} size={72} />
            </div>
            <span className="mb-1 flex items-center gap-1.5 rounded-full border border-edge bg-abyss/70 px-2.5 py-1 font-body text-[10px] font-bold tracking-widest uppercase backdrop-blur" style={{ color: st.color }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: st.color }} />
              {st.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {server && (() => {
              const re = server.roles.find((r) => r.emoji && (server.memberRoles[u.id] ?? []).includes(r.id))?.emoji;
              return re ? <span className="text-base leading-none">{re}</span> : null;
            })()}
            <h2 className="font-display text-lg font-black tracking-wide" style={{ color: u.color }}>
              {u.displayName}
            </h2>
            {server && <ServerTag server={server} />}
          </div>
          <button
            onClick={async () => {
              try { await navigator.clipboard.writeText(publicId(u)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
            }}
            className="group flex items-center gap-1.5 font-mono text-[11px] text-ink-dim transition-colors hover:text-neon-cyan"
          >
            {publicId(u)}
            {copied ? <Check size={10} className="text-neon-lime" /> : <Copy size={10} className="opacity-0 transition-opacity group-hover:opacity-100" />}
          </button>

          {server && <RoleBadge server={server} userId={u.id} />}

          {u.customStatus && (
            <p className="mt-2 rounded-lg border border-edge bg-abyss/50 px-3 py-1.5 font-body text-xs text-ink-dim italic">
              {u.customStatus}
            </p>
          )}
          {u.bio && <p className="mt-2 font-body text-sm leading-relaxed text-ink">{u.bio}</p>}

          {u.tags.length > 0 && (
            <div className="mt-3">
              <BadgeRow tags={u.tags} createdAt={u.createdAt} size={15} />
            </div>
          )}

          {badges.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {badges.map((b) => {
                const Icon = b.icon;
                return (
                  <span key={b.label} title={b.label} className="flex items-center gap-1 rounded-md border border-edge bg-abyss/60 px-1.5 py-0.5">
                    <Icon size={11} style={{ color: b.color }} />
                    <span className="font-body text-[9px] font-bold tracking-widest text-ink-dim uppercase">{b.label}</span>
                  </span>
                );
              })}
            </div>
          )}

          {/* presentes recebidos */}
          {(u.gifts?.length ?? 0) > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {u.gifts!.slice(0, 12).map((g) => {
                const gift = giftById(g.giftId);
                if (!gift) return null;
                const from = users.find((x) => x.id === g.fromId);
                const Icon = gift.icon;
                const animated = "animated" in gift && gift.animated;
                return (
                  <span key={g.id} title={`${gift.name} de ${from?.displayName ?? "?"}`} className={`flex items-center gap-1 rounded-md border border-edge bg-abyss/60 px-1.5 py-0.5 ${animated ? "animate-pulse" : ""}`}>
                    <Icon size={11} style={{ color: gift.color }} />
                    <span className="font-body text-[9px] font-bold tracking-widest text-ink-dim uppercase">{gift.name}</span>
                  </span>
                );
              })}
            </div>
          )}

          {memberSince && (
            <p className="mt-3 font-body text-[10px] text-ink-dim/60">no Clutch desde {memberSince}</p>
          )}

          {note && <p className="mt-2 font-body text-xs text-neon-cyan">{note}</p>}

          {/* ações */}
          {!isSelf && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => { openDm(u.id); onClose(); }}
                className="btn-neon flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-[10px] font-bold tracking-widest uppercase"
              >
                <MessageCircle size={13} /> Mensagem
              </button>
              {isFriend ? (
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-neon-lime/40 bg-neon-lime/10 py-2.5 font-display text-[10px] font-bold tracking-widest text-neon-lime uppercase">
                  <Check size={13} /> Amigos
                </div>
              ) : reqSent ? (
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-edge bg-abyss/60 py-2.5 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                  Pedido enviado
                </div>
              ) : reqIncoming ? (
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-neon-cyan/40 bg-neon-cyan/10 py-2.5 font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">
                  <UserPlus size={13} /> Ele(a) te adicionou
                </div>
              ) : (
                <button
                  onClick={() => {
                    const err = sendFriendRequest(`${u.username}#${u.tag ?? "0000"}`);
                    setNote(err ?? "Solicitação enviada ✓");
                  }}
                  className="btn-ghost flex items-center justify-center gap-1.5 rounded-xl border border-neon-purple/40 py-2.5 font-display text-[10px] font-bold tracking-widest text-neon-purple uppercase transition-colors hover:bg-neon-purple/10"
                >
                  <UserPlus size={13} /> Adicionar
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* Host global — montar uma vez no ChatApp. Escuta o evento e renderiza o card. */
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
