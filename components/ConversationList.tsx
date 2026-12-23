"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore, isVipActive } from "@/lib/store";
import type { DmChannel, User } from "@/lib/types";
import { Ban, Check, Plus, UserMinus, UserPlus, Users, X, Zap } from "lucide-react";
import { Avatar } from "./Avatar";
import AddFriendModal from "./AddFriendModal";

const EMPTY_IDS: string[] = [];

export default function ConversationList({
  activeId,
  onOpen,
  footer,
}: {
  activeId: string | null;
  onOpen: (dmId: string) => void;
  footer?: React.ReactNode;
}) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const dms = useStore((s) => s.dms);
  const friends = useStore((s) => s.friends);
  const friendRequests = useStore((s) => s.friendRequests);
  const blockedIds = useStore((s) => s.blockedIds);
  const messages = useStore((s) => s.messages);

  const acceptRequest = useStore((s) => s.acceptRequest);
  const declineRequest = useStore((s) => s.declineRequest);
  const openDm = useStore((s) => s.openDm);
  const createGroupDm = useStore((s) => s.createGroupDm);
  const removeFriend = useStore((s) => s.removeFriend);
  const blockUser = useStore((s) => s.blockUser);

  const [tab, setTab] = useState<"dms" | "friends">("dms");
  const [addOpen, setAddOpen] = useState(false);
  const [addInitial, setAddInitial] = useState("");

  // link /add?u=..&t=.. -> abre o modal de adicionar amigo já preenchido
  useEffect(() => {
    const pending = sessionStorage.getItem("cc-pending-friend");
    if (!pending) return;
    sessionStorage.removeItem("cc-pending-friend");
    const t = setTimeout(() => {
      setAddInitial(pending);
      setAddOpen(true);
      setTab("friends");
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const [groupMode, setGroupMode] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const me = users.find((u) => u.id === sessionId);
  const myRequests = friendRequests.filter((r) => r.toId === sessionId);
  const sentRequests = friendRequests.filter((r) => r.fromId === sessionId);
  const myFriends = friends[sessionId ?? ""] ?? EMPTY_IDS;
  const myBlocked = blockedIds[sessionId ?? ""] ?? EMPTY_IDS;

  const friendUsers = myFriends
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is User => !!u && !myBlocked.includes(u.id));

  const onlineFriends = friendUsers.filter((u) => u.status !== "offline");
  const offlineFriends = friendUsers.filter((u) => u.status === "offline");

  const sortedDms = useMemo(
    () =>
      [...dms]
        .filter((d) => d.memberIds.includes(sessionId ?? ""))
        .sort((a, b) => {
          const la = messages[a.id]?.at(-1)?.ts ?? a.createdAt;
          const lb = messages[b.id]?.at(-1)?.ts ?? b.createdAt;
          return lb - la;
        }),
    [dms, messages, sessionId]
  );

  const dmTitle = (dm: DmChannel) => {
    if (dm.name) return dm.name;
    const other = users.find((u) => u.id === dm.memberIds.find((id) => id !== sessionId));
    return other?.displayName ?? "???";
  };

  const dmPreview = (dm: DmChannel) => {
    const last = messages[dm.id]?.at(-1);
    if (!last) return "conversa iniciada";
    const who = last.system ? "" : `${users.find((u) => u.id === last.authorId)?.displayName}: `;
    return `${who}${last.content || "anexo"}`.slice(0, 42);
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-edge/60 bg-panel/80 backdrop-blur">
      <div className="border-b border-edge/60 px-3 pt-3 pb-2">
        <div className="mb-2 flex gap-1 rounded-lg bg-abyss/60 p-1">
          {(["dms", "friends"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-md py-1.5 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                tab === t ? "btn-neon" : "text-ink-dim hover:text-ink"
              }`}
            >
              {t === "dms" ? "Conversas" : "Amigos"}
            </button>
          ))}
        </div>
        <button
          onClick={() => { setAddInitial(""); setAddOpen(true); }}
          className="btn-neon mb-2 flex w-full items-center justify-center gap-2 rounded-lg py-2 font-display text-[10px] font-bold tracking-[0.2em] uppercase"
        >
          <UserPlus size={13} /> Adicionar amigo
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {tab === "dms" ? (
          <>
            {sortedDms.length === 0 && (
              <p className="px-2 py-6 text-center font-body text-xs text-ink-dim/60">
                nenhuma conversa — adicione amigos ou inicie um grupo
              </p>
            )}
            {sortedDms.map((dm) => {
              const active = dm.id === activeId;
              const last = messages[dm.id]?.at(-1);
              const lastAuthor = last && !last.system ? users.find((u) => u.id === last.authorId) : null;
              return (
                <button
                  key={dm.id}
                  onClick={() => onOpen(dm.id)}
                  className={`mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-all ${
                    active ? "bg-neon-cyan/10 shadow-[inset_2px_0_0_#e8e8e8]" : "hover:bg-panel-2"
                  }`}
                >
                  {dm.name ? (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neon-purple/20 text-neon-purple">
                      <Users size={16} />
                    </span>
                  ) : (
                    <Avatar user={users.find((u) => u.id === dm.memberIds.find((id) => id !== sessionId))!} size={36} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-body text-sm font-semibold ${active ? "text-neon-cyan" : "text-ink"}`}>
                      {dmTitle(dm)}
                    </p>
                    <p className="truncate font-body text-[11px] text-ink-dim/70">
                      {lastAuthor && <span style={{ color: lastAuthor.color }}>{lastAuthor.displayName}: </span>}
                      {dmPreview(dm)}
                    </p>
                  </div>
                  {last && (
                    <span className="shrink-0 font-body text-[9px] text-ink-dim/50">
                      {new Date(last.ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                </button>
              );
            })}
          </>
        ) : (
          <>
            {myRequests.length > 0 && (
              <div className="mb-3">
                <p className="mb-1 px-2 font-body text-[10px] font-bold tracking-widest text-neon-pink uppercase">
                  Solicitações ({myRequests.length})
                </p>
                {myRequests.map((r) => {
                  const from = users.find((u) => u.id === r.fromId);
                  if (!from) return null;
                  return (
                    <div key={r.id} className="mb-1 flex items-center gap-2 rounded-lg border border-neon-pink/20 bg-neon-pink/5 px-2 py-1.5">
                      <Avatar user={from} size={28} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-body text-xs font-semibold" style={{ color: from.color }}>{from.displayName}</p>
                        <p className="font-body text-[9px] text-ink-dim">quer ser seu amigo</p>
                      </div>
                      <button onClick={() => acceptRequest(r.id)} title="Aceitar" className="rounded bg-neon-lime/20 p-1 text-neon-lime hover:bg-neon-lime/30"><Check size={13} /></button>
                      <button onClick={() => declineRequest(r.id)} title="Recusar" className="rounded bg-neon-red/20 p-1 text-neon-red hover:bg-neon-red/30"><X size={13} /></button>
                    </div>
                  );
                })}
              </div>
            )}

            {sentRequests.length > 0 && (
              <div className="mb-3">
                <p className="mb-1 px-2 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                  Enviadas ({sentRequests.length})
                </p>
                {sentRequests.map((r) => {
                  const to = users.find((u) => u.id === r.toId);
                  if (!to) return null;
                  return (
                    <div key={r.id} className="mb-1 flex items-center gap-2 rounded-lg px-2 py-1.5">
                      <Avatar user={to} size={28} />
                      <p className="min-w-0 flex-1 truncate font-body text-xs text-ink-dim">{to.displayName} — pendente</p>
                      <button onClick={() => declineRequest(r.id)} className="font-body text-[10px] text-ink-dim hover:text-neon-red">cancelar</button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mb-2 flex items-center justify-between px-2">
              <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                Amigos — {friendUsers.length}
              </p>
              <button
                onClick={() => setGroupMode((v) => !v)}
                className="flex items-center gap-1 font-body text-[10px] font-bold text-neon-purple hover:text-neon-cyan"
                title="Criar conversa em grupo"
              >
                <Plus size={11} /> grupo
              </button>
            </div>

            {groupMode && (
              <div className="mb-2 rounded-lg border border-neon-purple/30 bg-neon-purple/5 p-2">
                <input
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Nome do grupo"
                  className="neon-input mb-2 w-full rounded px-2 py-1 font-body text-xs text-ink"
                />
                <div className="mb-2 flex flex-wrap gap-1">
                  {friendUsers.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setPicked((p) => p.includes(f.id) ? p.filter((x) => x !== f.id) : [...p, f.id])}
                      className={`rounded-full border px-2 py-0.5 font-body text-[10px] ${
                        picked.includes(f.id) ? "border-neon-purple bg-neon-purple/20 text-neon-purple" : "border-edge text-ink-dim"
                      }`}
                    >
                      {f.displayName}
                    </button>
                  ))}
                </div>
                <button
                  disabled={picked.length === 0}
                  onClick={() => {
                    const id = createGroupDm(groupName.trim() || "Grupo", picked);
                    setGroupMode(false); setGroupName(""); setPicked([]);
                    onOpen(id);
                  }}
                  className="btn-neon w-full rounded-lg py-1.5 font-display text-[10px] font-bold tracking-widest uppercase disabled:opacity-30"
                >
                  Criar grupo ({picked.length})
                </button>
              </div>
            )}

            {[
              ["Online", onlineFriends],
              ["Offline", offlineFriends],
            ].map(([label, list]) =>
              (list as User[]).length > 0 ? (
                <div key={label as string} className="mb-2">
                  <p className="mb-1 px-2 font-body text-[10px] font-bold tracking-widest text-ink-dim/70 uppercase">
                    {label as string} — {(list as User[]).length}
                  </p>
                  {(list as User[]).map((f) => (
                    <div
                      key={f.id}
                      className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-panel-2"
                    >
                      <button
                        onClick={() => {
                          const id = openDm(f.id);
                          onOpen(id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <Avatar user={f} size={32} />
                        <div className="min-w-0">
                          <p className="truncate font-body text-sm font-semibold" style={{ color: f.color }}>
                            {f.displayName}
                            {isVipActive(f) && <Zap size={10} className="ml-1 inline fill-neon-amber text-neon-amber" />}
                          </p>
                          <p className="truncate font-body text-[10px] text-ink-dim/60">
                            {f.customStatus || f.tags.slice(0, 2).join(" • ")}
                          </p>
                        </div>
                      </button>
                      <div className="hidden gap-1 group-hover:flex">
                        <button
                          onClick={() => blockUser(f.id)}
                          title="Bloquear"
                          className="rounded p-1 text-ink-dim hover:text-neon-red"
                        >
                          <Ban size={12} />
                        </button>
                        <button
                          onClick={() => removeFriend(f.id)}
                          title="Remover amigo"
                          className="rounded p-1 text-ink-dim hover:text-neon-pink"
                        >
                          <UserMinus size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null
            )}

            {friendUsers.length === 0 && (
              <p className="px-2 py-4 text-center font-body text-xs text-ink-dim/60">
                sem amigos ainda — use o campo acima para adicionar
              </p>
            )}
          </>
        )}
      </div>

      {addOpen && (
        <AddFriendModal
          initialValue={addInitial}
          onClose={() => { setAddOpen(false); setAddInitial(""); }}
        />
      )}

      {footer ?? (me && (
        <div className="border-t border-edge/60 px-3 py-2.5">
          <p className="font-body text-[10px] text-ink-dim/50">
            {me.displayName} • {friendUsers.length} amigos
          </p>
        </div>
      ))}
    </aside>
  );
}
