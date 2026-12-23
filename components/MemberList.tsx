"use client";

import { Gavel, LogOut, MessageCircle, Zap } from "lucide-react";
import { useStore, canModerate, isVipActive } from "@/lib/store";
import { Avatar } from "./Avatar";
import { RoleBadge } from "./RolesModal";
import { ServerTag } from "./ServerTag";
import { openUserPreview } from "./UserPreview";
import type { Server } from "@/lib/types";

export default function MemberList({ server }: { server: Server }) {
  const users = useStore((s) => s.users);
  const sessionId = useStore((s) => s.sessionId);
  const kickMember = useStore((s) => s.kickMember);
  const banMember = useStore((s) => s.banMember);
  const openDm = useStore((s) => s.openDm);

  const isGod = users.find((u) => u.id === sessionId)?.isOwner === true;
  const iCanMod = isGod || (sessionId ? canModerate(server, sessionId) : false);

  const sortMembers = (a: (typeof users)[0], b: (typeof users)[0]) => {
    const rank = (u: (typeof users)[0]) =>
      u.id === server.ownerId ? 0 : (server.memberRoles[u.id]?.length ?? 0) > 0 ? 1 : 2;
    return rank(a) - rank(b) || a.displayName.localeCompare(b.displayName);
  };

  const online = server.memberIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u && u.status !== "offline")
    .sort(sortMembers);

  const offline = server.memberIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u && u.status === "offline")
    .sort(sortMembers);

  const renderMember = (u: (typeof users)[0]) => {
    const isOwner = u.id === server.ownerId;
    const isSelf = u.id === sessionId;
    const showMod = iCanMod && !isOwner && !isSelf;
    // emoji personalizado do cargo (nível 3+) — ex: OWNER 👑
    const roleEmoji = server.roles.find(
      (r) => r.emoji && (server.memberRoles[u.id] ?? []).includes(r.id)
    )?.emoji;
    return (
      <div
        key={u.id}
        className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-panel-2/70"
      >
        <button
          onClick={() => openUserPreview(u.id, server.id)}
          className="flex min-w-0 flex-1 select-none items-center gap-2.5 text-left"
          title={isSelf ? "Seu perfil" : "Ver perfil"}
        >
          <Avatar user={u} size={30} />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              {roleEmoji && <span className="shrink-0 text-[11px] leading-none">{roleEmoji}</span>}
              <p className={`truncate font-body text-sm font-semibold ${u.nameEffect === "name-chroma" ? "name-chroma" : ""}`} style={u.nameEffect === "name-chroma" ? undefined : { color: u.color }}>
                {u.displayName}
              </p>
              <ServerTag server={server} />
              {isVipActive(u) && <Zap size={10} className="fill-neon-amber text-neon-amber" />}
            </div>
            <p className="truncate font-body text-[11px] text-ink-dim/70">
              {u.customStatus || u.tags.slice(0, 2).join(" • ")}
            </p>
          </div>
        </button>
        {!isSelf && (
          <button
            onClick={(e) => { e.stopPropagation(); openDm(u.id); }}
            title="Abrir DM"
            className="hidden rounded p-1 text-ink-dim hover:text-neon-cyan group-hover:block"
          >
            <MessageCircle size={13} />
          </button>
        )}
        <RoleBadge server={server} userId={u.id} />
        {showMod && (
          <div className="hidden gap-0.5 group-hover:flex">
            <button
              onClick={() => kickMember(server.id, u.id)}
              title="Expulsar"
              className="rounded p-1 text-ink-dim hover:text-neon-amber"
            >
              <LogOut size={12} />
            </button>
            <button
              onClick={() => banMember(server.id, u.id)}
              title="Banir"
              className="rounded p-1 text-ink-dim hover:text-neon-red"
            >
              <Gavel size={12} />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-56 shrink-0 overflow-y-auto border-l border-edge/60 bg-panel/60 px-3 py-4 backdrop-blur">
      <p className="mb-3 px-1 font-body text-[11px] font-bold tracking-[0.2em] text-ink-dim uppercase">
        Online — {online.length}
      </p>
      <div className="space-y-1">{online.map(renderMember)}</div>

      {offline.length > 0 && (
        <>
          <p className="mb-3 mt-5 px-1 font-body text-[11px] font-bold tracking-[0.2em] text-ink-dim/60 uppercase">
            Offline — {offline.length}
          </p>
          <div className="space-y-1 opacity-50">{offline.map(renderMember)}</div>
        </>
      )}
    </aside>
  );
}
