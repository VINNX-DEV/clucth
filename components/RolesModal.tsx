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

export const PERM_OPTIONS = [
  { id: "kick", label: "Expulsar" },
  { id: "ban", label: "Banir" },
  { id: "manageChannels", label: "Canais" },
  { id: "manageRoles", label: "Cargos" },
  { id: "manageServer", label: "Servidor" },
  { id: "manageMessages", label: "Mensagens" },
  { id: "mentionEveryone", label: "@everyone" },
];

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
  const setRoleBadge = useStore((s) => s.setRoleBadge);
  const setRoleEmoji = useStore((s) => s.setRoleEmoji);
  const [roleMsg, setRoleMsg] = useState<string | null>(null);

  const uploadBadge = (roleId: string, f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return setRoleMsg("use PNG, JPG, WEBP ou GIF");
    if (f.size > 300 * 1024) return setRoleMsg("imagem muito grande (máx 300KB)");
    const reader = new FileReader();
    reader.onload = () => {
      const err = setRoleBadge(server.id, roleId, String(reader.result));
      setRoleMsg(err ?? "insígnia atualizada");
    };
    reader.readAsDataURL(f);
  };

  const [name, setName] = useState("");
  const [color, setColor] = useState(ROLE_COLORS[0]);
  const [perms, setPerms] = useState<string[]>([]);

  const isGod = users.find((u) => u.id === sessionId)?.isOwner === true;
  const isOwner = server.ownerId === sessionId || isGod;
  const canManage = isOwner || server.roles.some((r) => (server.memberRoles[sessionId!] ?? []).includes(r.id) && r.permissions.includes("manageRoles"));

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
            <div className="mt-2 flex flex-wrap gap-1">
              {PERM_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPerms((ps) => ps.includes(p.id) ? ps.filter((x) => x !== p.id) : [...ps, p.id])}
                  className={`rounded-full border px-2 py-0.5 font-body text-[10px] font-semibold transition-all ${
                    perms.includes(p.id) ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {roleMsg && <p className="font-body text-[11px] text-neon-cyan">{roleMsg}</p>}
        {server.roles.length > 0 && (
          <div className="space-y-1.5">
            {server.roles.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-edge bg-abyss/40 px-3 py-2">
                <div className="flex items-center gap-2">
                  {r.badgeImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.badgeImage} alt={r.name} className="h-5 w-5 rounded object-cover" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color, boxShadow: `0 0 6px ${r.color}` }} />
                  )}
                  <span className="font-display text-xs font-bold tracking-widest" style={{ color: r.color }}>{r.name}</span>
                  {r.emoji && <span className="text-sm">{r.emoji}</span>}
                  {r.permissions.length > 0 && (
                    <span className="font-body text-[9px] text-ink-dim">{r.permissions.length} perms</span>
                  )}
                </div>
                <span className="flex items-center gap-2">
                  {canManage && (
                    <>
                      <label className="cursor-pointer rounded border border-edge px-1.5 py-0.5 font-body text-[9px] text-ink-dim hover:text-neon-cyan" title="Enviar imagem da insígnia">
                        🖼
                        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => uploadBadge(r.id, e.target.files?.[0])} />
                      </label>
                      <input
                        className="w-10 rounded border border-edge bg-abyss/60 px-1 py-0.5 text-center text-[11px]"
                        placeholder="🔥"
                        maxLength={4}
                        defaultValue={r.emoji ?? ""}
                        title={(server.level ?? 0) < 3 ? "figurinha desbloqueia no nível 3" : "figurinha do cargo"}
                        disabled={(server.level ?? 0) < 3}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v !== (r.emoji ?? "")) {
                            const err = setRoleEmoji(server.id, r.id, v);
                            if (err) setRoleMsg(err);
                          }
                        }}
                      />
                    </>
                  )}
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
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-display text-[9px] font-bold tracking-widest"
          style={{ background: `${r.color}22`, color: r.color, border: `1px solid ${r.color}55` }}
        >
          {r.badgeImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.badgeImage} alt="" className="h-3 w-3 rounded-sm object-cover" />
          )}
          {r.name}
          {r.emoji && <span>{r.emoji}</span>}
        </span>
      ))}
    </>
  );
}
