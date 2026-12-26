"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useStore, publicId } from "@/lib/store";
import { api } from "@/lib/api";
import { Modal } from "./Modals";
import { SERVER_LEVELS, levelInfo } from "@/lib/levels";
import { Avatar } from "./Avatar";
import {
  Activity, Check, ChevronDown, Copy, Crown, Hash, Link2, Lock, Mail,
  MessageSquare, Search, Server, ShieldCheck, Trash2, Users, Zap,
} from "lucide-react";

const inputCls = "neon-input w-full rounded-lg px-3 py-2 font-body text-sm text-ink";
const btnCls = "btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase";
const chipCls = "rounded-lg border border-edge bg-abyss/60 px-2 py-1 font-body text-[10px] text-ink-dim";

const origin = () => (typeof window !== "undefined" ? window.location.origin : "");
const friendLink = (u: { username: string; tag?: string }) =>
  `${origin()}/add?u=${encodeURIComponent(u.username)}&t=${encodeURIComponent(u.tag ?? "0000")}`;
const inviteLink = (code: string) => `${origin()}/invite/${encodeURIComponent(code)}`;

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/* ---------------- PAINEL ADMIN UNIFICADO ---------------- */

type Tab = "geral" | "usuarios" | "servidores" | "links" | "give";

function AdminHub({ onClose, canOwner }: { onClose: () => void; canOwner: boolean }) {
  const users = useStore((s) => s.users);
  const servers = useStore((s) => s.servers);
  const channels = useStore((s) => s.channels);
  const messages = useStore((s) => s.messages);
  const dms = useStore((s) => s.dms);
  const friends = useStore((s) => s.friends);
  const customEmojis = useStore((s) => s.customEmojis);

  const adminSetFlag = useStore((s) => s.adminSetFlag);
  const adminSetServerLevel = useStore((s) => s.adminSetServerLevel);
  const adminAdjustImpulse = useStore((s) => s.adminAdjustImpulse);
  const adminDeleteServer = useStore((s) => s.adminDeleteServer);
  const adminDeleteUser = useStore((s) => s.adminDeleteUser);
  const adminGiveVip = useStore((s) => s.adminGiveVip);
  const adminGiveCoins = useStore((s) => s.adminGiveCoins);
  const adminGiveImpulse = useStore((s) => s.adminGiveImpulse);
  const [giveTarget, setGiveTarget] = useState<string>("");
  const [giveTier, setGiveTier] = useState<import("@/lib/types").VipTier>("ouro");
  const [giveDays, setGiveDays] = useState(30);
  const [giveAmount, setGiveAmount] = useState(100);

  const [tab, setTab] = useState<Tab>("geral");
  const [q, setQ] = useState("");
  const [openUser, setOpenUser] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch {
      setMsg("não consegui copiar — copie manualmente");
    }
  };

  /* ---------- estatísticas derivadas ---------- */
  const stats = useMemo(() => {
    const msgCount: Record<string, number> = {};
    for (const list of Object.values(messages)) {
      for (const m of list) if (m.authorId !== "system") msgCount[m.authorId] = (msgCount[m.authorId] ?? 0) + 1;
    }
    const userServers = (uid: string) => servers.filter((s) => s.memberIds.includes(uid));
    const userDms = (uid: string) => dms.filter((d) => d.memberIds.includes(uid)).length;
    return { msgCount, userServers, userDms };
  }, [messages, servers, dms]);

  const online = users.filter((u) => u.status !== "offline").length;
  const totalMsgs = Object.values(messages).reduce((n, m) => n + m.length, 0);
  const totalFriends = Object.values(friends).reduce((n, l) => n + l.length, 0) / 2;

  const statusCount = users.reduce<Record<string, number>>((acc, u) => {
    acc[u.status] = (acc[u.status] ?? 0) + 1;
    return acc;
  }, {});

  // auditoria recente de todos os servidores
  const recentAudit = useMemo(() => {
    const actorName = (id: string) => users.find((u) => u.id === id)?.displayName ?? id;
    return servers
      .flatMap((s) => s.audit.map((a) => ({ ...a, serverName: s.name })))
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 15)
      .map((a) => ({ ...a, actorName: actorName(a.actorId) }));
  }, [servers, users]);

  const topServers = useMemo(
    () => [...servers].sort((a, b) => b.memberIds.length - a.memberIds.length).slice(0, 6),
    [servers]
  );

  /* ---------- filtros ---------- */
  const ql = q.trim().toLowerCase();
  const filteredUsers = users.filter(
    (u) =>
      !ql ||
      u.username.toLowerCase().includes(ql) ||
      u.displayName.toLowerCase().includes(ql) ||
      publicId(u).toLowerCase().includes(ql) ||
      (u.email ?? "").toLowerCase().includes(ql)
  );
  const filteredServers = servers.filter(
    (s) => !ql || s.name.toLowerCase().includes(ql) || s.ownerId.toLowerCase().includes(ql)
  );

  const flag = (targetId: string, f: "isOwner" | "isDev" | "vip", v: boolean) => {
    const err = adminSetFlag(targetId, f, v);
    setMsg(err ?? "atualizado");
  };

  const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: "geral", label: "Visão geral", icon: <Activity size={12} /> },
    { id: "usuarios", label: `Usuários (${users.length})`, icon: <Users size={12} /> },
    { id: "servidores", label: `Servidores (${servers.length})`, icon: <Server size={12} /> },
    { id: "links", label: "Links", icon: <Link2 size={12} /> },
    { id: "give", label: "Give", icon: <Zap size={12} /> },
  ];

  return (
    <Modal title={canOwner ? "Painel Owner" : "Painel Developer"} onClose={onClose} xl>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-xl border border-neon-amber/40 bg-neon-amber/5 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                tab === t.id ? "bg-neon-amber/20 text-neon-amber" : "text-ink-dim hover:text-ink"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
        <span className="font-body text-[10px] text-ink-dim">
          {users.length} users • {online} online • {totalMsgs} msgs
        </span>
      </div>

      {(tab === "usuarios" || tab === "servidores" || tab === "links") && (
        <div className="relative mb-3">
          <Search size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-dim" />
          <input
            className={`${inputCls} pl-8`}
            placeholder={tab === "usuarios" ? "buscar usuário (nome, @user, #tag, e-mail)…" : tab === "servidores" ? "buscar servidor…" : "filtrar links…"}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      )}

      {/* ============ VISÃO GERAL ============ */}
      {tab === "geral" && (
        <div className="space-y-4">
          <button
            onClick={() => {
              const st = useStore.getState();
              const dump = JSON.stringify(
                { users: st.users, servers: st.servers, channels: st.channels, messages: st.messages, dms: st.dms },
                null, 2
              );
              const blob = new Blob([dump], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `clutch-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
            }}
            className="btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase"
          >
            ⬇ Exportar backup (JSON)
          </button>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Usuários", value: users.length, icon: <Users size={14} /> },
              { label: "Online", value: online, icon: <Activity size={14} /> },
              { label: "Servidores", value: servers.length, icon: <Server size={14} /> },
              { label: "Mensagens", value: totalMsgs, icon: <MessageSquare size={14} /> },
              { label: "Canais", value: channels.length, icon: <Hash size={14} /> },
              { label: "DMs", value: dms.length, icon: <MessageSquare size={14} /> },
              { label: "Amizades", value: Math.round(totalFriends), icon: <Users size={14} /> },
              { label: "Emojis", value: customEmojis.length, icon: <Zap size={14} /> },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-edge bg-abyss/40 px-3 py-2.5">
                <p className="flex items-center gap-1.5 font-display text-lg font-black text-ink">
                  {s.icon}
                  {s.value}
                </p>
                <p className="font-body text-[10px] tracking-widest text-ink-dim uppercase">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-edge bg-abyss/40 p-3">
              <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Status</p>
              <div className="flex flex-wrap gap-2">
                {(["online", "idle", "dnd", "offline"] as const).map((st) => (
                  <span key={st} className="rounded-lg border border-edge bg-abyss/60 px-2.5 py-1 font-body text-[10px] text-ink-dim">
                    {st}: <b className="text-ink">{statusCount[st] ?? 0}</b>
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-edge bg-abyss/40 p-3">
              <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Maiores servidores</p>
              <div className="space-y-1">
                {topServers.map((s) => (
                  <div key={s.id} className="flex items-center justify-between font-body text-[11px]">
                    <span className="truncate text-ink">{s.name}</span>
                    <span className="shrink-0 text-ink-dim">{s.memberIds.length} membros</span>
                  </div>
                ))}
                {!topServers.length && <p className="font-body text-[11px] text-ink-dim/60">nenhum servidor</p>}
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
              Auditoria recente
            </p>
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {recentAudit.map((a) => (
                <div key={a.id} className="flex items-center gap-2 rounded-lg border border-edge/60 bg-abyss/30 px-2.5 py-1.5 font-body text-[11px]">
                  <span className="shrink-0 text-ink-dim">{fmtDate(a.ts)}</span>
                  <span className="shrink-0 font-semibold text-neon-cyan">{a.actorName}</span>
                  <span className="shrink-0 rounded bg-neon-amber/10 px-1.5 py-0.5 font-display text-[9px] font-bold tracking-wider text-neon-amber uppercase">
                    {a.action}
                  </span>
                  <span className="truncate text-ink-dim">{a.detail}</span>
                  <span className="ml-auto shrink-0 text-ink-dim/50">{a.serverName}</span>
                </div>
              ))}
              {!recentAudit.length && <p className="font-body text-[11px] text-ink-dim/60">sem registros</p>}
            </div>
          </div>
        </div>
      )}

      {/* ============ USUÁRIOS ============ */}
      {tab === "usuarios" && (
        <div className="max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
          {filteredUsers.map((u) => {
            const expanded = openUser === u.id;
            const srvList = stats.userServers(u.id);
            const dmCount = stats.userDms(u.id);
            const msgCount = stats.msgCount[u.id] ?? 0;
            const friendCount = friends[u.id]?.length ?? 0;
            const fl = friendLink(u);
            return (
              <div key={u.id} className="rounded-xl border border-edge bg-abyss/40">
                <button
                  onClick={() => setOpenUser(expanded ? null : u.id)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left"
                >
                  <Avatar user={u} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-body text-sm font-semibold" style={{ color: u.color }}>
                      {u.displayName}
                      {u.isOwner && <Crown size={11} className="fill-neon-amber text-neon-amber" />}
                      {u.isDev && <ShieldCheck size={11} className="text-neon-cyan" />}
                      {u.vip && <Zap size={10} className="fill-neon-amber text-neon-amber" />}
                      <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: u.status === "online" ? "#4ade80" : u.status === "idle" ? "#facc15" : u.status === "dnd" ? "#f87171" : "#555" }} />
                    </p>
                    <p className="truncate font-body text-[10px] text-ink-dim/70">
                      {publicId(u)} • @{u.username} • {msgCount} msgs • {srvList.length} servers
                    </p>
                  </div>
                  <ChevronDown size={14} className={`shrink-0 text-ink-dim transition-transform ${expanded ? "rotate-180" : ""}`} />
                </button>

                {expanded && (
                  <div className="border-t border-edge/60 px-3 py-2.5">
                    <div className="mb-2 grid grid-cols-2 gap-x-4 gap-y-1 font-body text-[11px] text-ink-dim">
                      <span className="flex items-center gap-1.5"><Mail size={10} /> {u.email || "—"}</span>
                      <span className="flex items-center gap-1.5"><Activity size={10} /> {u.status}</span>
                      <span>criado em {fmtDate(u.createdAt)}</span>
                      <span>impulse {u.impulse ?? 0} • boosts {u.boosts?.length ?? 0} • {friendCount} amigos • {dmCount} DMs</span>
                    </div>
                    {srvList.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1">
                        {srvList.map((s) => (
                          <span key={s.id} className={chipCls}>{s.name}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {canOwner && (["isOwner", "isDev", "vip"] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => flag(u.id, f, !u[f])}
                          className={`rounded-lg border px-2 py-1 font-display text-[8px] font-bold tracking-widest uppercase transition-all ${
                            u[f]
                              ? "border-neon-amber/60 bg-neon-amber/15 text-neon-amber"
                              : "border-edge text-ink-dim/60 hover:text-ink-dim"
                          }`}
                          title={f === "isOwner" ? "Owner — acesso total" : f === "isDev" ? "Developer" : "VIP"}
                        >
                          {f === "isOwner" ? "own" : f === "isDev" ? "dev" : "vip"}
                        </button>
                      ))}
                      <button
                        onClick={() => copy(`fl-${u.id}`, fl)}
                        className="ml-auto flex items-center gap-1 rounded-lg border border-neon-cyan/40 px-2 py-1 font-display text-[9px] font-bold tracking-widest text-neon-cyan uppercase transition-colors hover:bg-neon-cyan/10"
                        title={fl}
                      >
                        {copied === `fl-${u.id}` ? <Check size={10} /> : <Copy size={10} />}
                        link de amigo
                      </button>
                      {canOwner && !u.isOwner && (
                        <button
                          onClick={() => {
                            if (!confirm(`Apagar a conta de ${u.displayName} (@${u.username})? Essa ação remove o usuário do sistema.`)) return;
                            const err = adminDeleteUser(u.id);
                            if (err) alert(err);
                          }}
                          className="flex items-center gap-1 rounded-lg border border-neon-red/40 px-2 py-1 font-display text-[9px] font-bold tracking-widest text-neon-red uppercase transition-colors hover:bg-neon-red/10"
                          title="Apagar conta"
                        >
                          <Trash2 size={10} /> apagar conta
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {!filteredUsers.length && <p className="py-6 text-center font-body text-xs text-ink-dim">nenhum usuário encontrado</p>}
        </div>
      )}

      {/* ============ GIVE MODE ============ */}
      {tab === "give" && (
        <div className="space-y-4">
          <p className="font-body text-xs text-ink-dim">
            Give mode — conceda VIP, Clutch Coins e Impulse a qualquer usuário.
          </p>
          <div>
            <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Usuário</label>
            <select className={inputCls} value={giveTarget} onChange={(e) => setGiveTarget(e.target.value)}>
              <option value="">selecione…</option>
              {users.filter((u) => !u.isBot).map((u) => (
                <option key={u.id} value={u.id}>{u.displayName} (@{u.username})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-neon-amber/30 bg-neon-amber/5 p-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Plano VIP</label>
              <select className={inputCls} value={giveTier} onChange={(e) => setGiveTier(e.target.value as any)}>
                {["bronze", "prata", "ouro", "platina", "diamante", "obscuro", "supremo"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Dias</label>
              <input type="number" min={1} max={3650} className={inputCls} value={giveDays} onChange={(e) => setGiveDays(Number(e.target.value))} />
            </div>
            <div className="flex items-end">
              <button
                className={btnCls}
                onClick={() => {
                  if (!giveTarget) return setMsg("selecione um usuário");
                  const err = adminGiveVip(giveTarget, giveTier, giveDays);
                  setMsg(err ?? "VIP concedido");
                }}
              >
                Dar VIP
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-edge bg-abyss/40 p-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Quantidade</label>
              <input type="number" className={inputCls} value={giveAmount} onChange={(e) => setGiveAmount(Number(e.target.value))} />
            </div>
            <div className="flex items-end">
              <button className={btnCls} onClick={() => {
                if (!giveTarget) return setMsg("selecione um usuário");
                const err = adminGiveCoins(giveTarget, giveAmount);
                setMsg(err ?? "coins concedidos");
              }}>Dar Coins</button>
            </div>
            <div className="flex items-end">
              <button className={btnCls} onClick={() => {
                if (!giveTarget) return setMsg("selecione um usuário");
                const err = adminGiveImpulse(giveTarget, giveAmount);
                setMsg(err ?? "impulse concedido");
              }}>Dar Impulse</button>
            </div>
          </div>
          {msg && <p className="font-body text-xs text-neon-cyan">{msg}</p>}
        </div>
      )}

      {/* ============ SERVIDORES ============ */}
      {tab === "servidores" && (
        <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
          {filteredServers.map((s) => {
            const lvl = levelInfo(s.level);
            const owner = users.find((u) => u.id === s.ownerId);
            const voiceCount = s.channelIds.filter((cid) => channels.find((c) => c.id === cid)?.type === "voice").length;
            return (
              <div key={s.id} className="rounded-xl border border-edge bg-abyss/40 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-display text-xs font-bold tracking-wider text-ink uppercase">{s.name}</p>
                  <span className="shrink-0 font-body text-[10px] text-ink-dim">
                    {s.memberIds.length} membros • {s.channelIds.length} canais ({voiceCount} voz) • {s.events.length} eventos
                  </span>
                </div>
                <p className="mt-0.5 truncate font-body text-[10px] text-ink-dim/70">
                  dono: {owner?.displayName ?? s.ownerId} • auditoria: {s.audit.length} registros
                  {s.tag ? ` • tag [${s.tag}]` : ""}{s.public ? " • público" : ""}
                </p>
                {s.invites.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {s.invites.map((inv) => (
                      <button
                        key={inv.code}
                        onClick={() => copy(`inv-${s.id}-${inv.code}`, inviteLink(inv.code))}
                        className="flex items-center gap-1 rounded-md border border-neon-lime/30 bg-neon-lime/5 px-1.5 py-0.5 font-mono text-[10px] text-neon-lime transition-colors hover:bg-neon-lime/15"
                        title={`${inv.uses} usos • clique para copiar o link`}
                      >
                        {copied === `inv-${s.id}-${inv.code}` ? <Check size={9} /> : <Copy size={9} />}
                        {inv.code}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {SERVER_LEVELS.map((l) => (
                    <button
                      key={l.level}
                      onClick={() => { adminSetServerLevel(s.id, l.level); setMsg(null); }}
                      className={`rounded-lg border px-2 py-1 font-display text-[9px] font-bold tracking-widest uppercase transition-all ${
                        (s.level ?? 0) === l.level
                          ? "border-neon-amber/60 bg-neon-amber/15 text-neon-amber"
                          : "border-edge text-ink-dim/60 hover:text-ink-dim"
                      }`}
                      title={`${l.label} — ${l.emojiMax} emojis, impulse máx ${l.impulseMax}`}
                    >
                      L{l.level}
                    </button>
                  ))}
                  <span className="font-body text-[10px] text-ink-dim">
                    {lvl.label} • impulse {s.impulse ?? 0}/{lvl.impulseMax}
                  </span>
                  <span className="ml-auto flex gap-1">
                    <button onClick={() => adminAdjustImpulse(s.id, -1)} className={btnCls}>-imp</button>
                    <button onClick={() => adminAdjustImpulse(s.id, 1)} className={btnCls}>+imp</button>
                    <button
                      onClick={() => { if (confirm(`Deletar servidor ${s.name}?`)) { const err = adminDeleteServer(s.id); setMsg(err ?? "servidor excluído"); } }}
                      className="rounded-lg border border-neon-red/40 p-1.5 text-neon-red/70 transition-colors hover:bg-neon-red/10 hover:text-neon-red"
                      title="Deletar servidor"
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                </div>
              </div>
            );
          })}
          {!filteredServers.length && <p className="py-6 text-center font-body text-xs text-ink-dim">nenhum servidor encontrado</p>}
        </div>
      )}

      {/* ============ LINKS ============ */}
      {tab === "links" && (
        <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto pr-1">
          <div>
            <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
              Convites de servidor ({servers.reduce((n, s) => n + s.invites.length, 0)})
            </p>
            <div className="space-y-1">
              {servers.flatMap((s) =>
                s.invites
                  .filter((inv) => !ql || s.name.toLowerCase().includes(ql) || inv.code.toLowerCase().includes(ql))
                  .map((inv) => {
                    const key = `allinv-${s.id}-${inv.code}`;
                    const link = inviteLink(inv.code);
                    return (
                      <button
                        key={key}
                        onClick={() => copy(key, link)}
                        className="flex w-full items-center gap-2 rounded-lg border border-edge/60 bg-abyss/30 px-2.5 py-1.5 text-left transition-colors hover:border-neon-lime/40"
                        title={link}
                      >
                        {copied === key ? <Check size={11} className="shrink-0 text-neon-lime" /> : <Copy size={11} className="shrink-0 text-ink-dim" />}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-body text-[11px] font-semibold text-ink">{s.name}</span>
                          <span className="block truncate font-mono text-[9px] text-ink-dim/70">/invite/{inv.code} • {inv.uses} usos</span>
                        </span>
                      </button>
                    );
                  })
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
              Links de amizade ({users.length})
            </p>
            <div className="space-y-1">
              {filteredUsers.map((u) => {
                const key = `allfl-${u.id}`;
                const link = friendLink(u);
                return (
                  <button
                    key={key}
                    onClick={() => copy(key, link)}
                    className="flex w-full items-center gap-2 rounded-lg border border-edge/60 bg-abyss/30 px-2.5 py-1.5 text-left transition-colors hover:border-neon-cyan/40"
                    title={link}
                  >
                    {copied === key ? <Check size={11} className="shrink-0 text-neon-lime" /> : <Copy size={11} className="shrink-0 text-ink-dim" />}
                    <Avatar user={u} size={18} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-body text-[11px] font-semibold text-ink">{u.displayName}</span>
                      <span className="block truncate font-mono text-[9px] text-ink-dim/70">{publicId(u)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {msg && <p className="mt-3 font-body text-xs text-neon-lime">{msg}</p>}
    </Modal>
  );
}

/* ---------------- exports usadas pelo ChatApp ---------------- */

export function OwnerPanelModal({ onClose }: { onClose: () => void }) {
  const [code, setCode] = useState("");
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (ok) return <AdminHub onClose={onClose} canOwner />;

  return (
    <Modal title="Acesso Owner (2FA)" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-neon-amber/30 bg-neon-amber/5 p-3">
          <div className="mt-0.5 rounded-lg bg-neon-amber/10 p-2 text-neon-amber"><Lock size={16} /></div>
          <div>
            <p className="font-display text-sm font-bold text-ink">Confirma??o 2FA</p>
            <p className="mt-1 font-body text-xs text-ink-dim">Digite o c?digo 2FA para abrir o painel owner. Isso evita acesso acidental e protege a??es sens?veis.</p>
          </div>
        </div>
        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="C?digo 2FA"
          className={inputCls}
          autoComplete="one-time-code"
        />
        {err && <p className="font-body text-xs text-neon-red">{err}</p>}
        <button
          disabled={loading || !code.trim()}
          onClick={async () => {
            setLoading(true); setErr(null);
            try {
              const r = await api.action("verifyOwnerAccess", [code.trim()]);
              if (r.ok) setOk(true);
              else setErr(r.error ?? "C?digo 2FA incorreto");
            } catch (e: any) {
              setErr(e?.message ?? "Erro ao verificar");
            } finally { setLoading(false); }
          }}
          className="btn-neon w-full rounded-xl py-2.5 font-display text-[11px] font-bold tracking-widest uppercase disabled:opacity-50"
        >
          {loading ? "Verificando..." : "Desbloquear painel"}
        </button>
      </div>
    </Modal>
  );
}

export function DevPanelModal({ onClose }: { onClose: () => void }) {
  return <AdminHub onClose={onClose} canOwner={false} />;
}
