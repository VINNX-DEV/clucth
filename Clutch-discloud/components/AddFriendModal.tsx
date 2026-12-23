"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Link2, Send, UserPlus } from "lucide-react";
import { useStore, publicId } from "@/lib/store";
import { Modal } from "./Modals";
import { Avatar } from "./Avatar";
import type { User } from "@/lib/types";

/** extrai "username" ou "username#TAG" de texto livre, @menção ou link */
export function parseFriendQuery(raw: string): { username: string; tag: string | null } | null {
  const s = raw.trim();
  if (!s) return null;
  // link /add?u=user&t=TAG ou qualquer URL com user#TAG na query/path
  const hashMatch = s.match(/([A-Za-z0-9_.-]{2,32})#([A-Za-z0-9]{3,8})/);
  if (hashMatch) return { username: hashMatch[1], tag: hashMatch[2].toUpperCase() };
  try {
    const u = new URL(s, "http://x");
    const q = u.searchParams.get("u");
    if (q) {
      const t = u.searchParams.get("t");
      return { username: q.replace(/^@/, ""), tag: t ? t.toUpperCase() : null };
    }
  } catch { /* não é url */ }
  const last = s.split("/").filter(Boolean).pop() ?? s;
  const clean = last.split("?")[0].replace(/^@/, "").trim();
  if (!clean || clean.length > 40) return null;
  return { username: clean, tag: null };
}

export function findUserByQuery(users: User[], raw: string): User | null {
  const p = parseFriendQuery(raw);
  if (!p) return null;
  const uname = p.username.toLowerCase();
  return (
    users.find((u) => u.username.toLowerCase() === uname && (!p.tag || (u.tag ?? "0000").toUpperCase() === p.tag)) ?? null
  );
}

export function friendLink(u: User): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/add?u=${encodeURIComponent(u.username)}&t=${encodeURIComponent(u.tag ?? "0000")}`;
}

export default function AddFriendModal({
  initialValue = "",
  onClose,
}: {
  initialValue?: string;
  onClose: () => void;
}) {
  const users = useStore((s) => s.users);
  const sessionId = useStore((s) => s.sessionId);
  const friends = useStore((s) => s.friends);
  const sendFriendRequest = useStore((s) => s.sendFriendRequest);
  const openDm = useStore((s) => s.openDm);

  const [value, setValue] = useState(initialValue);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const found = useMemo(() => findUserByQuery(users, value), [users, value]);
  const me = users.find((u) => u.id === sessionId);
  const alreadyFriend = !!found && (friends[sessionId ?? ""] ?? []).includes(found.id);
  const isSelf = found?.id === sessionId;

  const submit = () => {
    const p = parseFriendQuery(value);
    if (!p) {
      setMsg({ ok: false, text: "cole um usuário, username#TAG ou o link do perfil" });
      return;
    }
    const query = p.tag ? `${p.username}#${p.tag}` : p.username;
    const err = sendFriendRequest(query);
    if (err) {
      setMsg({ ok: false, text: err });
    } else {
      setMsg({ ok: true, text: `Solicitação enviada para ${found?.displayName ?? p.username}!` });
      setValue("");
    }
  };

  const copyLink = async (u: User) => {
    try {
      await navigator.clipboard.writeText(friendLink(u));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* ignore */ }
  };

  return (
    <Modal title="Adicionar amigo" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-xl border border-edge bg-abyss/40 p-3">
          <p className="font-body text-[11px] leading-relaxed text-ink-dim">
            Você pode adicionar pelo <b className="text-ink">nome de usuário</b>, pelo{" "}
            <b className="text-neon-cyan">username#TAG</b> ou colando o{" "}
            <b className="text-ink">link do perfil</b>.
          </p>
          <p className="mt-1.5 font-body text-[10px] text-ink-dim/60">
            Dica: no seu perfil, clique no seu username#TAG para copiar seu link de amigo.
          </p>
        </div>

        <div className="relative">
          <UserPlus size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-dim" />
          <input
            autoFocus
            value={value}
            onChange={(e) => { setValue(e.target.value); setMsg(null); }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="username#TAG ou link do perfil"
            className="neon-input w-full rounded-xl py-2.5 pr-3 pl-9 font-body text-sm text-ink"
          />
        </div>

        {/* preview do usuário encontrado */}
        {found && !isSelf && (
          <div className="flex items-center gap-3 rounded-xl border border-neon-cyan/30 bg-neon-cyan/5 p-3">
            <Avatar user={found} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-bold" style={{ color: found.color }}>
                {found.displayName}
              </p>
              <p className="font-mono text-[10px] text-ink-dim">{publicId(found)}</p>
              <p className="font-body text-[10px] text-ink-dim/60">
                {found.customStatus || (found.status !== "offline" ? "online" : "offline")}
              </p>
            </div>
            <button
              onClick={() => void copyLink(found)}
              title="Copiar link de amigo"
              className="rounded-lg border border-edge p-2 text-ink-dim transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              {copied ? <Check size={14} className="text-neon-lime" /> : <Link2 size={14} />}
            </button>
          </div>
        )}
        {found && isSelf && (
          <p className="rounded-lg border border-neon-amber/40 bg-neon-amber/10 px-3 py-2 font-body text-xs text-neon-amber">
            esse é você mesmo — peça o link pra um amigo
          </p>
        )}
        {alreadyFriend && (
          <p className="rounded-lg border border-neon-lime/40 bg-neon-lime/10 px-3 py-2 font-body text-xs text-neon-lime">
            vocês já são amigos — abra uma conversa no chat
          </p>
        )}

        {msg && (
          <p className={`font-body text-xs ${msg.ok ? "text-neon-lime" : "text-neon-red"}`}>{msg.text}</p>
        )}

        <div className="flex gap-2">
          <button
            onClick={submit}
            disabled={!parseFriendQuery(value) || alreadyFriend || isSelf}
            className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 font-display text-[11px] font-bold tracking-[0.2em] uppercase disabled:opacity-40"
          >
            <Send size={13} /> Enviar solicitação
          </button>
          {found && !alreadyFriend && !isSelf && (
            <button
              onClick={() => { openDm(found.id); onClose(); }}
              className="btn-ghost rounded-xl px-4 font-display text-[10px] font-bold tracking-widest uppercase"
              title="Se já são amigos, abrir DM"
            >
              DM
            </button>
          )}
        </div>

        {me && (
          <button
            onClick={() => void copyLink(me)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-edge py-2 font-body text-[11px] text-ink-dim transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
          >
            {copied ? <Check size={12} className="text-neon-lime" /> : <Copy size={12} />}
            copiar MEU link de amigo
          </button>
        )}
        <p className="text-center font-body text-[9px] text-ink-dim/50">
          seu id público: <span className="font-mono text-ink-dim">{me ? publicId(me) : "—"}</span>
        </p>
      </div>
    </Modal>
  );
}
