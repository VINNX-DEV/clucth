"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import type { Server } from "@/lib/types";
import { Modal } from "./Modals";
import { Avatar } from "./Avatar";

export const ROLE_COLORS = [
  "#e8e8e8", "#b0b0b0", "#d4d4d4", "#8a8a8a", "#cfcfcf", "#9a9a9a", "#e0e0e0", "#787878",
  "#f87171", "#fb923c", "#facc15", "#4ade80", "#22d3ee", "#60a5fa", "#a78bfa", "#f472b6",
];

// permissões agrupadas estilo Discord — cada id é verificado no servidor
export const PERM_GROUPS: { label: string; options: { id: string; label: string; hint?: string }[] }[] = [
  {
    label: "Geral",
    options: [
      { id: "administrator", label: "Administrador", hint: "Todas as permissões — só vale neste servidor" },
    ],
  },
  {
    label: "Membros",
    options: [
      { id: "kick", label: "Expulsar membros" },
      { id: "ban", label: "Banir membros" },
    ],
  },
  {
    label: "Canais e mensagens",
    options: [
      { id: "manageChannels", label: "Gerenciar canais" },
      { id: "manageMessages", label: "Gerenciar mensagens" },
    ],
  },
  {
    label: "Servidor",
    options: [
      { id: "manageRoles", label: "Gerenciar cargos" },
      { id: "manageServer", label: "Gerenciar servidor" },
      { id: "mentionEveryone", label: "Mencionar @everyone" },
    ],
  },
];

export const PERM_OPTIONS = PERM_GROUPS.flatMap((g) => g.options);

const PRESETS: Record<string, string[]> = {
  ADMIN: ["kick", "ban", "manageChannels", "manageRoles", "manageServer", "mentionEveryone", "manageMessages"],
  MOD: ["kick", "manageMessages", "mentionEveryone"],
  MEMBRO: [],
};

export function RolesEditor({ server }: { server: Server }) {
  const users = useStore((s) => s.users);
  const sessionId = useStore((s) => s.sessionId);
  const createRole = useStore((s) => s.createRole);
  const deleteRole = useStore((s) => s.deleteRole);
  const toggleMemberRole = useStore((s) => s.toggleMemberRole);
  const setRoleEmoji = useStore((s) => s.setRoleEmoji);
  const emojiUnlocked = (server.level ?? 0) >= 3;

  const [name, setName] = useState("");
  const [color, setColor] = useState(ROLE_COLORS[0]);
  const [perms, setPerms] = useState<string[]>([]);

  const isGod = users.find((u) => u.id === sessionId)?.isOwner === true;
  const isOwner = server.ownerId === sessionId || isGod;
  const myPerms = (server.memberRoles[sessionId!] ?? [])
    .flatMap((rid) => server.roles.find((r) => r.id === rid)?.permissions ?? []);
  const canManage = isOwner || myPerms.includes("manageRoles") || myPerms.includes("administrator");

  const members = server.memberIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u);

  return (
    <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
        {canManage && (
          <div className="rounded-xl border border-edge bg-abyss/50 p-3">
            <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
              Novo cargo
            </p>
            <div className="flex gap-2">
              <input
                className="neon-input min-w-0 flex-1 rounded-lg px-3 py-2 font-body text-sm text-ink"
                placeholder="nome do cargo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={16}
              />
              <button
                onClick={() => {
                  if (!name.trim()) return;
                  createRole(server.id, name.trim(), color, perms);
                  setName(""); setPerms([]);
                }}
                className="btn-neon shrink-0 rounded-lg px-3 font-display text-[10px] font-bold tracking-widest uppercase"
              >
                Add
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ROLE_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full transition-transform ${color === c ? "scale-125 ring-2 ring-white/60" : "opacity-70 hover:opacity-100"}`}
                  style={{ background: c, boxShadow: `0 0 8px ${c}88` }}
                />
              ))}
            </div>
            <div className="mt-3 space-y-3">
              {PERM_GROUPS.map((g) => (
                <div key={g.label}>
                  <p className="mb-1 font-body text-[10px] font-bold tracking-widest text-ink-dim/70 uppercase">
                    {g.label}
                  </p>
                  <div className="space-y-1">
                    {g.options.map((p) => {
                      const on = perms.includes(p.id);
                      const isAdmin = p.id === "administrator";
                      return (
                        <button
                          key={p.id}
                          onClick={() =>
                            setPerms((ps) => {
                              if (isAdmin) return on ? ps.filter((x) => x !== p.id) : [p.id];
                              const next = on ? ps.filter((x) => x !== p.id) : [...ps, p.id];
                              return next.filter((x) => x !== "administrator" || !isAdmin);
                            })
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                            on
                              ? isAdmin
                                ? "border-neon-red/60 bg-neon-red/10"
                                : "border-neon-cyan/50 bg-neon-cyan/10"
                              : "border-edge/60 bg-panel/40 hover:border-edge"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className={`block truncate font-body text-[11px] font-semibold ${on ? (isAdmin ? "text-neon-red" : "text-neon-cyan") : "text-ink-dim"}`}>
                              {p.label}
                            </span>
                            {p.hint && <span className="block truncate font-body text-[9px] text-ink-dim/60">{p.hint}</span>}
                          </span>
                          <span
                            className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${on ? (isAdmin ? "bg-neon-red" : "bg-neon-cyan") : "bg-edge"}`}
                          >
                            <span
                              className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${on ? "left-3.5" : "left-0.5"}`}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {server.roles.length > 0 && (
          <div className="space-y-1.5">
            {server.roles.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-edge bg-abyss/40 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color, boxShadow: `0 0 6px ${r.color}` }} />
                  <span className="font-display text-xs font-bold tracking-widest" style={{ color: r.color }}>{r.name}</span>
                  {r.emoji && <span className="text-xs leading-none">{r.emoji}</span>}
                  {canManage && emojiUnlocked && (
                    <input
                      defaultValue={r.emoji ?? ""}
                      placeholder="emoji"
                      maxLength={4}
                      title="Emoji ao lado do nome (nível 3+)"
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== (r.emoji ?? "")) setRoleEmoji(server.id, r.id, v);
                      }}
                      className="w-14 rounded border border-edge bg-abyss px-1.5 py-0.5 text-center font-body text-[11px] text-ink"
                    />
                  )}
                  {r.permissions.length > 0 && (
                    <span className="font-body text-[9px] text-ink-dim">{r.permissions.length} perms</span>
                  )}
                </div>
                <span className="flex items-center gap-2">
                  <span className="font-body text-[11px] text-ink-dim">
                    {Object.values(server.memberRoles).flat().filter((x) => x === r.id).length}
                  </span>
                  {canManage && (
                    <button onClick={() => deleteRole(server.id, r.id)} className="font-body text-[11px] text-ink-dim hover:text-neon-red">✕</button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-1.5">
          <p className="font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Membros</p>
          {members.map((u) => {
            const isMemberOwner = u.id === server.ownerId;
            const memberRoleIds = isMemberOwner ? [] : server.memberRoles[u.id] ?? [];
            return (
              <div key={u.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-edge/60 bg-abyss/30 px-3 py-2">
                <Avatar user={u} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-sm font-semibold" style={{ color: u.color }}>{u.displayName}</p>
                  <p className="font-body text-[10px] text-ink-dim/60">@{u.username}</p>
                </div>
                {isMemberOwner ? (
                  <span className="rounded bg-neon-amber/15 px-2 py-0.5 font-display text-[9px] font-bold tracking-widest text-neon-amber">DONO</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {server.roles
                      .filter((r) => memberRoleIds.includes(r.id))
                      .map((r) => (
                        <span
                          key={r.id}
                          className="rounded px-1.5 py-0.5 font-display text-[9px] font-bold tracking-widest"
                          style={{ background: `${r.color}22`, color: r.color, border: `1px solid ${r.color}55` }}
                        >
                          {r.emoji && <span className="mr-0.5">{r.emoji}</span>}
                          {r.name}
                        </span>
                      ))}
                    {memberRoleIds.length === 0 && (
                      <span className="rounded bg-edge/60 px-2 py-0.5 font-display text-[9px] font-bold tracking-widest text-ink-dim">MEMBRO</span>
                    )}
                    {isOwner && server.roles.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => toggleMemberRole(server.id, u.id, r.id)}
                        title={`${memberRoleIds.includes(r.id) ? "Remover" : "Adicionar"} ${r.name}`}
                        className={`h-5 w-5 rounded-full border-2 transition-all ${
                          memberRoleIds.includes(r.id) ? "scale-110" : "opacity-30 hover:opacity-70"
                        }`}
                        style={{ borderColor: r.color, background: memberRoleIds.includes(r.id) ? r.color : "transparent" }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
    </div>
  );
}

export default function RolesModal({
  server,
  onClose,
}: {
  server: Server;
  onClose: () => void;
}) {
  return (
    <Modal title={`Cargos — ${server.name}`} onClose={onClose}>
      <RolesEditor server={server} />
    </Modal>
  );
}

export function RoleBadge({ server, userId }: { server: Server; userId: string }) {
  if (userId === server.ownerId) {
    return <span className="rounded bg-neon-amber/15 px-2 py-0.5 font-display text-[9px] font-bold tracking-widest text-neon-amber">DONO</span>;
  }
  const roleIds = server.memberRoles[userId] ?? [];
  const roles = server.roles.filter((r) => roleIds.includes(r.id));
  if (!roles.length) {
    return <span className="rounded bg-edge/60 px-2 py-0.5 font-display text-[9px] font-bold tracking-widest text-ink-dim">MEMBRO</span>;
  }
  return (
    <>
      {roles.map((r) => (
        <span
          key={r.id}
          className="rounded px-2 py-0.5 font-display text-[9px] font-bold tracking-widest"
          style={{ background: `${r.color}22`, color: r.color, border: `1px solid ${r.color}55` }}
        >
          {r.name}
        </span>
      ))}
    </>
  );
}
