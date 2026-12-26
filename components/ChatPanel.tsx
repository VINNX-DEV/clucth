"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore, hasPerm } from "@/lib/store";
import type { Attachment, DmChannel, Message, Server } from "@/lib/types";
import { Markdown } from "@/lib/markdown";
import {
  BarChart3, Gift, Mic, Paperclip, Pencil, Pin, Plus, Reply, Search, Smile, SmilePlus, Trash2,
  Users, VolumeX, X, Zap,
} from "lucide-react";
import { BACKGROUNDS } from "@/lib/backgrounds";
import { GIFTS } from "@/lib/gifts";
import { Avatar } from "./Avatar";
import { openUserPreview } from "./UserPreview";
import EmojiPicker, { EmojiText } from "./EmojiPicker";
import "./effects.css";

const fmt = (ts: number) =>
  new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const fmtFull = (ts: number) =>
  new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const QUICK_REACT = ["❤️","😂","😮","🔥","💯","👀"];
const EMPTY_IDS: string[] = [];

function EmbedCard({ embed }: { embed: NonNullable<Message["embeds"]>[number] }) {
  const color = embed.color || "#58d6ff";
  return (
    <div className="mt-2 max-w-lg overflow-hidden rounded-lg border border-edge/70 bg-abyss/50" style={{ borderLeftWidth: 4, borderLeftColor: color }}>
      <div className="space-y-2 p-3">
        {embed.author?.name && (
          <div className="flex items-center gap-2">
            {embed.author.iconUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={embed.author.iconUrl} alt="" className="h-5 w-5 rounded-full object-cover" />
            )}
            {embed.author.url ? (
              <a href={embed.author.url} target="_blank" rel="noreferrer" className="font-body text-[11px] font-semibold text-ink hover:underline">{embed.author.name}</a>
            ) : (
              <span className="font-body text-[11px] font-semibold text-ink">{embed.author.name}</span>
            )}
          </div>
        )}
        {embed.title && (
          embed.url ? (
            <a href={embed.url} target="_blank" rel="noreferrer" className="block font-display text-sm font-bold text-neon-cyan hover:underline">{embed.title}</a>
          ) : (
            <p className="font-display text-sm font-bold text-ink">{embed.title}</p>
          )
        )}
        {embed.description && <div className="font-body text-[13px] leading-relaxed text-ink/90"><MessageBody content={embed.description} /></div>}
        {!!embed.fields?.length && (
          <div className="grid grid-cols-12 gap-2 pt-1">
            {embed.fields.map((f, i) => (
              <div key={i} className={f.inline ? "col-span-4" : "col-span-12"}>
                <p className="font-display text-[10px] font-bold tracking-wide text-ink-dim uppercase">{f.name}</p>
                <p className="whitespace-pre-wrap break-words font-body text-[12px] text-ink/90">{f.value}</p>
              </div>
            ))}
          </div>
        )}
        {embed.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={embed.image} alt="" className="mt-1 max-h-72 w-auto max-w-full rounded-md border border-edge/50 object-cover" />
        )}
        {(embed.footer?.text || embed.timestamp) && (
          <div className="flex items-center gap-2 pt-1 font-body text-[10px] text-ink-dim">
            {embed.footer?.iconUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={embed.footer.iconUrl} alt="" className="h-4 w-4 rounded-full object-cover" />
            )}
            {embed.footer?.text && <span>{embed.footer.text}</span>}
            {embed.footer?.text && embed.timestamp && <span>•</span>}
            {embed.timestamp && <span>{fmtFull(embed.timestamp)}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function ComponentRows({ rows }: { rows: NonNullable<Message["components"]> }) {
  const [clicked, setClicked] = useState<string | null>(null);
  const styleCls = (s?: string) => {
    switch (s) {
      case "primary": return "bg-[#5865f2] text-white hover:bg-[#4752c4]";
      case "success": return "bg-[#248046] text-white hover:bg-[#1a6334]";
      case "danger": return "bg-[#da373c] text-white hover:bg-[#a12d31]";
      case "link": return "bg-panel-2 text-neon-cyan border border-edge hover:border-neon-cyan/50";
      default: return "bg-panel-2 text-ink border border-edge hover:border-ink/30";
    }
  };
  return (
    <div className="mt-2 space-y-1.5">
      {rows.map((row, ri) => (
        <div key={ri} className="flex flex-wrap gap-2">
          {row.components.map((btn, bi) => {
            const key = `${ri}-${bi}`;
            const inner = <span className="flex items-center gap-1.5">{btn.emoji && <span>{btn.emoji}</span>}{btn.label}</span>;
            const cls = `rounded-md px-3 py-1.5 font-display text-[11px] font-bold tracking-wide transition-colors disabled:opacity-50 ${styleCls(btn.style)}`;
            if (btn.style === "link" && btn.url) {
              return <a key={key} href={btn.url} target="_blank" rel="noreferrer" className={cls}>{inner}</a>;
            }
            return (
              <button
                key={key}
                disabled={btn.disabled}
                className={cls}
                onClick={() => {
                  if (btn.url) { window.open(btn.url, "_blank", "noopener,noreferrer"); return; }
                  if (btn.customId) {
                    navigator.clipboard?.writeText(btn.customId).catch(() => {});
                    setClicked(key);
                    setTimeout(() => setClicked(null), 1200);
                  }
                }}
                title={btn.customId ? `custom_id: ${btn.customId}` : undefined}
              >
                {inner}{clicked === key ? " ✓" : ""}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function MessageBody({ content }: { content: string }) {
  const customEmojis = useStore((s) => s.customEmojis);
  const emojiRe = /(<:[\w-]+:[\w-]+>|:[\w-]+:)/g;
  if (!customEmojis.length || !emojiRe.test(content)) return <Markdown text={content} />;
  emojiRe.lastIndex = 0;
  const parts = content.split(emojiRe);
  const matches = content.match(emojiRe) ?? [];
  return (
    <div className="whitespace-pre-wrap break-words">
      {parts.map((p, i) => (
        <span key={i}>
          {p && <Markdown text={p} />}
          {matches[i] && <EmojiText text={matches[i]} />}
        </span>
      ))}
    </div>
  );
}

export default function ChatPanel({
  channel,
  server,
  dm,
  onToggleMembers,
}: {
  channel: { id: string; name: string; type?: string; topic?: string };
  server?: Server | null;
  dm?: DmChannel | null;
  onToggleMembers?: () => void;
}) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const messages = useStore((s) => s.messages);
  const sendMessage = useStore((s) => s.sendMessage);
  const votePoll = useStore((s) => s.votePoll);
  const createPoll = useStore((s) => s.createPoll);
  const editMessage = useStore((s) => s.editMessage);
  const deleteMessage = useStore((s) => s.deleteMessage);
  const toggleReaction = useStore((s) => s.toggleReaction);
  const togglePin = useStore((s) => s.togglePin);
  const toggleMute = useStore((s) => s.toggleMute);
  const mutedIds = useStore((s) => s.mutedIds);
  const blockedIds = useStore((s) => s.blockedIds);
  const botCommands = useStore((s) => (s as any).botCommands ?? []);
  const myBlocked = blockedIds[sessionId ?? ""] ?? EMPTY_IDS;

  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showPins, setShowPins] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showPlus, setShowPlus] = useState(false);
  const [showPollComposer, setShowPollComposer] = useState(false);
  const [pollQ, setPollQ] = useState("");
  const [pollOpts, setPollOpts] = useState(["", ""]);
  const [pollErr, setPollErr] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [reactFor, setReactFor] = useState<string | null>(null);
  const [showGifts, setShowGifts] = useState(false);
  const [giftMsg, setGiftMsg] = useState<string | null>(null);
  const sendGift = useStore((s) => s.sendGift);
  const markRead = useStore((s) => s.markRead);
  const markMessagesRead = useStore((s) => s.markMessagesRead);
  const servers = useStore((s) => s.servers);
  const [mentionQ, setMentionQ] = useState<string | null>(null);
  const [mentionIdx, setMentionIdx] = useState(0);
  const [slashIdx, setSlashIdx] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const list = messages[channel.id] ?? [];
  const me = users.find((u) => u.id === sessionId);

  // limpa indicador de não lido ao abrir/ler o canal
  useEffect(() => {
    markRead(channel.id);
    markMessagesRead(channel.id);
  }, [channel.id, list.length, markRead, markMessagesRead]);

  // @ menção: candidatos (membros do servidor ou amigos em DM)
  const mentionCandidates = useMemo(() => {
    if (mentionQ === null) return [];
    const q = mentionQ.toLowerCase();
    const pool = server
      ? users.filter((u) => server.memberIds.includes(u.id))
      : users.filter((u) => (useStore.getState().friends[sessionId ?? ""] ?? []).includes(u.id));
    return pool
      .filter((u) => u.id !== sessionId && (u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [mentionQ, server, users, sessionId]);

  const pickMention = (username: string) => {
    setDraft((d) => d.replace(/@[\w.-]*$/, `@${username} `));
    setMentionQ(null);
    setMentionIdx(0);
  };

  const slashMode = draft.startsWith("/") && !draft.slice(1).includes(" ");
  const slashQuery = slashMode ? draft.slice(1).toLowerCase() : "";
  const slashCandidates = useMemo(() => {
    if (!slashMode) return [];
    return (botCommands as any[])
      .filter((c) => String(c.name ?? "").toLowerCase().includes(slashQuery))
      .slice(0, 8)
      .map((c) => {
        const bot = users.find((u) => u.id === c.botId);
        return { ...c, botName: bot?.displayName ?? bot?.username ?? "Bot", botAvatar: bot?.avatar ?? null, botColor: bot?.color ?? "#8b5cf6" };
      });
  }, [slashMode, slashQuery, botCommands, users]);
  const pickSlash = (name: string) => { setDraft(`/${name} `); setSlashIdx(0); };

  // topo do cargo (cor + figurinha) para exibir ao lado do nome — nível 3 libera figurinha
  const roleOf = (userId: string) => {
    if (!server) return null;
    const ids = server.memberRoles[userId] ?? [];
    const roles = server.roles.filter((r) => ids.includes(r.id)).sort((a, b) => (b.hierarchy ?? 0) - (a.hierarchy ?? 0));
    return roles[0] ?? null;
  };
  const isMuted = (mutedIds[sessionId ?? ""] ?? EMPTY_IDS).includes(channel.id);

  // cabeçalho: DM 1:1 ou grupo
  const dmInfo = useMemo(() => {
    if (!dm) return null;
    if (!dm.name) {
      const other = users.find((u) => u.id === dm.memberIds.find((id) => id !== sessionId));
      return { title: other?.displayName ?? "???", user: other ?? null, members: dm.memberIds };
    }
    return { title: dm.name, user: null, members: dm.memberIds };
  }, [dm, users, sessionId]);

  const canDeleteOthers = server ? hasPerm(server, sessionId, "manageMessages") : false;
  const displayList = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((msg) => msg.content.toLowerCase().includes(q) || msg.authorId.includes(q));
  }, [list, search]);

  const pinned = list.filter((m) => m.pinned);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [list.length, channel.id]);

  // typing fake em canais de servidor
  useEffect(() => {
    if (!server) return;
    const t = setInterval(() => {
      if (Math.random() < 0.4) {
        const others = server.memberIds.filter((id) => id !== sessionId && !myBlocked.includes(id));
        if (!others.length) return;
        const who = others[Math.floor(Math.random() * others.length)];
        setTypingUser(who);
        setTimeout(() => setTypingUser((w) => (w === who ? null : w)), 1800 + Math.random() * 2000);
      }
    }, 12000);
    return () => clearInterval(t);
  }, [server, sessionId, myBlocked]);

  const scrollToMsg = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.classList.add("glow-cyan");
    setTimeout(() => el?.classList.remove("glow-cyan"), 1200);
  };

  const submit = () => {
    if ((!draft.trim() && !attachments.length) || editingId) return;
    if (replyTo) {
      sendMessage(channel.id, draft, { replyTo: replyTo.id, attachments });
      setReplyTo(null);
    } else {
      sendMessage(channel.id, draft, { attachments });
    }
    setDraft("");
    setAttachments([]);
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).slice(0, 8).forEach((f) => {
      if (f.size > 20 * 1024 * 1024) return; // até 20MB por arquivo
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((a) => [
          ...a,
          { id: `${Date.now()}-${Math.random()}`, name: f.name, url: String(reader.result), mime: f.type, size: f.size },
        ]);
      };
      reader.readAsDataURL(f);
    });
  };

  /* mensagem por voz — grava áudio e anexa */
  const [recording, setRecording] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const toggleRecord = async () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          setAttachments((a) => [
            ...a,
            { id: `${Date.now()}-${Math.random()}`, name: "voz.webm", url: String(reader.result), mime: blob.type || "audio/webm", size: blob.size },
          ]);
        };
        reader.readAsDataURL(blob);
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      /* microfone negado */
    }
  };

  const saveEdit = () => {
    if (!editingId || !editDraft.trim()) return;
    editMessage(editingId, editDraft);
    setEditingId(null);
    setEditDraft("");
  };

  const typingName = typingUser ? users.find((u) => u.id === typingUser) : null;
  const headerUser = dmInfo?.user;

  const dmFx = dmInfo?.user?.dmEffect ? `fx-${dmInfo.user.dmEffect}` : "";
  return (
    <section
      className={`relative flex min-w-0 flex-1 flex-col bg-void/40 ${dmFx}`}
      style={server?.background && BACKGROUNDS[server.background]?.css ? { backgroundImage: BACKGROUNDS[server.background].css, backgroundColor: "#080808" } : undefined}
    >
      {/* header */}
      <header className="relative z-30 flex items-center gap-3 border-b border-edge/60 bg-panel/60 px-5 py-3 backdrop-blur">
        {dmInfo ? (
          <>
            {headerUser ? (
              <Avatar user={headerUser} size={26} />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neon-purple/20 text-neon-purple">
                <Users size={14} />
              </span>
            )}
            <div className="flex flex-col leading-tight">
              <span className="font-display text-sm font-bold tracking-wider text-ink">
                {dmInfo.title}
                {dmInfo.user?.vip && <Zap size={11} className="ml-1 inline fill-neon-amber text-neon-amber" />}
              </span>
              {dmInfo.user && (
                <span className="font-body text-[10px] text-ink-dim">
                  {dmInfo.user.customStatus || `@${dmInfo.user.username}`}
                </span>
              )}
            </div>
          </>
        ) : (
          <>
            <span className="font-display text-sm font-bold tracking-wider text-neon-cyan uppercase">
              #{channel.name}
            </span>
            {channel.topic && (
              <>
                <div className="mx-2 h-5 w-px bg-edge" />
                <span className="hidden max-w-52 truncate font-body text-xs text-ink-dim sm:block">
                  {channel.topic}
                </span>
              </>
            )}
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {dmInfo?.user && (
            <div className="relative">
              <button
                onClick={() => { setShowGifts((v) => !v); setGiftMsg(null); }}
                title="Enviar presente"
                className={`rounded-lg border px-2.5 py-1 transition-all ${
                  showGifts ? "border-neon-amber/60 text-neon-amber" : "border-edge text-ink-dim hover:text-neon-amber"
                }`}
              >
                <Gift size={13} />
              </button>
              {showGifts && (
                <div className="glass absolute top-9 right-0 z-50 w-52 rounded-xl p-2">
                  <p className="mb-1.5 px-1 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                    Presentear {dmInfo.user.displayName}
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {GIFTS.map((g) => {
                      const Icon = g.icon;
                      return (
                        <button
                          key={g.id}
                          title={g.name}
                          onClick={() => {
                            const err = sendGift(dmInfo.user!.id, g.id);
                            setGiftMsg(err ?? `Você enviou ${g.name}!`);
                            if (!err) setTimeout(() => setShowGifts(false), 900);
                          }}
                          className="flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 transition-colors hover:bg-panel-2"
                        >
                          <Icon size={16} style={{ color: g.color }} />
                          <span className="font-body text-[8px] text-ink-dim">{g.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {giftMsg && (
                    <p className={`mt-1.5 px-1 font-body text-[10px] ${giftMsg.includes("enviou") ? "text-neon-lime" : "text-neon-red"}`}>
                      {giftMsg}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          {isMuted && (
            <span className="inline-flex items-center gap-1 rounded bg-edge/60 px-2 py-0.5 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
              <VolumeX size={10} /> silenciado
            </span>
          )}
          <button
            onClick={() => setShowPins((v) => !v)}
            title="Mensagens fixadas"
            className={`rounded-lg border px-2.5 py-1 font-body text-xs transition-all ${
              showPins || pinned.length
                ? "border-neon-amber/50 text-neon-amber"
                : "border-edge text-ink-dim hover:text-ink"
            }`}
          >
            <Pin size={12} className={showPins || pinned.length ? "text-neon-amber" : "text-ink-dim"} />
            {pinned.length > 0 && <span>{pinned.length}</span>}
          </button>
          <button
            onClick={() => setShowSearch((v) => !v)}
            title="Buscar mensagens"
            className={`rounded-lg border px-2.5 py-1 font-body text-xs transition-all ${
              showSearch ? "border-neon-cyan/50 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
            }`}
          >
            <Search size={13} className={showSearch ? "text-neon-cyan" : "text-ink-dim"} />
          </button>
          {onToggleMembers && (
            <button
              onClick={onToggleMembers}
              className="rounded-lg border border-edge px-2.5 py-1 font-body text-xs font-semibold text-ink-dim transition-all hover:border-neon-pink/60 hover:text-neon-pink"
            >
              Membros
            </button>
          )}
        </div>
      </header>

      {/* pins */}
      {showPins && pinned.length > 0 && (
        <div className="border-b border-neon-amber/20 bg-neon-amber/5 px-5 py-2">
          {pinned.slice(0, 3).map((p) => {
            const a = users.find((u) => u.id === p.authorId);
            return (
              <button
                key={p.id}
                onClick={() => scrollToMsg(p.id)}
                className="flex w-full items-center gap-2 rounded px-2 py-1 text-left font-body text-xs text-ink-dim hover:bg-panel-2"
              >
                <Pin size={11} className="text-neon-amber" />
                <span style={{ color: a?.color }}>{a?.displayName ?? "?"}</span>
                <span className="truncate">{p.content}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* busca */}
      {showSearch && (
        <div className="flex items-center gap-2 border-b border-edge/40 bg-panel/40 px-5 py-1.5">
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar mensagens…"
            className="w-full bg-transparent font-body text-xs text-ink placeholder:text-ink-dim/50 focus:outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} className="font-body text-[10px] text-neon-pink">
              limpar ({displayList.length})
            </button>
          )}
        </div>
      )}

      {/* mensagens */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-5 py-4">
        {displayList.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="font-display text-4xl text-neon-cyan/40">#</div>
            <h3 className="mt-3 font-display text-lg font-bold tracking-widest text-ink uppercase">
              {dmInfo ? `Conversa com ${dmInfo.title}` : `Bem-vindo ao #${channel.name}`}
            </h3>
            <p className="mt-1 max-w-sm font-body text-sm text-ink-dim">
              Este é o começo da transmissão. Envie uma mensagem para acordar a rede.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {displayList.map((msg, i) => {
              const author = msg.system
                ? null
                : users.find((u) => u.id === msg.authorId) ?? ({
                    id: msg.authorId, username: "deleted", displayName: "Usuário removido",
                    color: "#888888", accent: "#888888", status: "offline", banner: "void",
                    tag: "0000", tags: [], email: "", createdAt: 0, avatar: null, bio: "", customStatus: "", vip: false,
                  } as any);
              const prev = displayList[i - 1];
              const grouped =
                prev && !msg.system && !prev.system && prev.authorId === msg.authorId && msg.ts - prev.ts < 300000;
              const replyMsg = msg.replyTo ? list.find((x) => x.id === msg.replyTo) : null;
              const replyAuthor = replyMsg ? users.find((u) => u.id === replyMsg.authorId) : null;
              const mine = msg.authorId === sessionId;
              const canDelete = mine || (canDeleteOthers && !msg.system);
              const myName = (users.find((u) => u.id === sessionId)?.username ?? "").toLowerCase();
              const mentionedMe = !mine && !!sessionId && !!myName && (
                new RegExp(`@${myName.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}\\b`, "i").test(msg.content ?? "") ||
                (/(^|\s)@everyone\b/i.test(msg.content ?? "") && !!server?.memberIds.includes(sessionId))
              );

              if (msg.system) {
                return (
                  <div key={msg.id} id={`msg-${msg.id}`} className="msg-in py-1 text-center">
                    <span className="rounded-full border border-edge bg-panel-2/60 px-3 py-1 font-body text-xs text-ink-dim">
                      {msg.content}
                    </span>
                  </div>
                );
              }
              if (!author) return null;

              return (
                <div
                  key={msg.id}
                  id={`msg-${msg.id}`}
                  onMouseEnter={() => setHoverId(msg.id)}
                  onMouseLeave={() => setHoverId(null)}
                  className={`msg-in msg-term group relative flex gap-3 rounded-lg px-2 py-1.5 transition-colors ${mentionedMe ? "border-l-2 border-amber-300/80 bg-amber-400/10 hover:bg-amber-400/15" : "hover:bg-panel-2/60"} ${grouped ? "" : "mt-3"}`}
                >
                  {grouped ? (
                    <span className="w-9 shrink-0 pt-0.5 text-right font-body text-[10px] text-ink-dim/0 transition-colors group-hover:text-ink-dim/60">
                      {fmt(msg.ts)}
                    </span>
                  ) : (
                    <button onClick={() => openUserPreview(author.id, server?.id)} className="shrink-0" title={`Ver perfil de ${author.displayName}`}>
                      <Avatar user={author} size={36} />
                    </button>
                  )}
                  <div className="min-w-0 flex-1">
                    {replyMsg && (
                      <button
                        onClick={() => scrollToMsg(replyMsg.id)}
                        className="mb-0.5 flex items-center gap-1.5 rounded px-1 font-body text-[11px] text-ink-dim hover:bg-panel-2"
                      >
                        <Reply size={11} className="text-neon-cyan" />
                        <span style={{ color: replyAuthor?.color }}>{replyAuthor?.displayName}</span>
                        <span className="truncate">{replyMsg.content || "anexo"}</span>
                      </button>
                    )}
                    {!grouped && (
                      <div className="flex flex-wrap items-baseline gap-2">
                        {(() => {
                          const topRole = roleOf(author.id);
                          const nameColor = topRole?.color ?? author.color;
                          const roleEmoji = (server?.level ?? 0) >= 3 ? topRole?.emoji : undefined;
                          return (
                            <button
                              onClick={() => openUserPreview(author.id, server?.id)}
                              className="font-display text-sm font-bold hover:underline"
                              style={{ color: nameColor, textShadow: `0 0 8px ${nameColor}66` }}
                            >
                              {author.displayName}
                              {roleEmoji && <span className="ml-1 text-sm">{roleEmoji}</span>}
                            </button>
                          );
                        })()}
                        {(() => {
                          // tag de clã equipada pelo autor — global, aparece em qualquer servidor
                          const tagSrv = author.activeTag ? servers.find((s) => s.id === author.activeTag) : null;
                          if (!tagSrv?.tag) return null;
                          const tc = tagSrv.tagColor ?? "#22d3ee";
                          return (
                            <span
                              className="rounded border px-1 font-mono text-[9px] font-bold"
                              style={{ borderColor: tc, color: tc, background: `${tc}1a` }}
                            >
                              {tagSrv.tagEmoji ? `${tagSrv.tagEmoji} ` : ""}{tagSrv.tag}
                            </span>
                          );
                        })()}
                        {author.vip && <Zap size={10} className="fill-neon-amber text-neon-amber" />}
                        <span className="font-body text-[11px] text-ink-dim/70">{fmt(msg.ts)}</span>
                        {msg.edited && <span className="font-body text-[10px] text-ink-dim/50">(editada)</span>}
                        {mine && (() => {
                          const readers = (msg.readBy ?? []).filter((id) => id !== sessionId);
                          return (
                            <span
                              title={readers.length ? `Lida por ${readers.map((id) => users.find((u) => u.id === id)?.displayName ?? "?").join(", ")}` : "Enviada"}
                              className={`font-body text-[10px] ${readers.length ? "text-neon-cyan" : "text-ink-dim/40"}`}
                            >
                              {readers.length ? "✓✓" : "✓"}
                            </span>
                          );
                        })()}
                      </div>
                    )}

                    {editingId === msg.id ? (
                      <div className="mt-1 flex gap-2">
                        <input
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit();
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="neon-input flex-1 rounded-lg px-3 py-1.5 font-body text-[15px] text-ink"
                        />
                        <button onClick={saveEdit} className="btn-neon rounded-lg px-3 font-display text-[10px] font-bold uppercase">OK</button>
                      </div>
                    ) : (
                      msg.content && <MessageBody content={msg.content} />
                    )}

                    {/* embeds */}
                    {!!msg.embeds?.length && msg.embeds.map((em, i) => <EmbedCard key={i} embed={em} />)}

                    {/* componentes v2 */}
                    {!!msg.components?.length && <ComponentRows rows={msg.components} />}

                    {/* anexos */}
                    {msg.attachments.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {msg.attachments.map((a) =>
                          a.mime.startsWith("image/") ? (
                            <a key={a.id} href={a.url} target="_blank" rel="noreferrer">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={a.url}
                                alt={a.name}
                                className="max-h-48 max-w-xs rounded-lg border border-edge object-cover transition-transform hover:scale-[1.02]"
                              />
                            </a>
                          ) : a.mime.startsWith("audio/") ? (
                            <audio key={a.id} controls src={a.url} className="max-w-xs rounded-lg border border-edge" />
                          ) : (
                            <a
                              key={a.id}
                              href={a.url}
                              download={a.name}
                              className="flex items-center gap-2 rounded-lg border border-edge bg-panel-2/70 px-3 py-2 font-body text-xs text-neon-cyan hover:border-neon-cyan/50"
                            >
                              <Paperclip size={12} className="text-neon-cyan" /> {a.name} <span className="text-ink-dim">({(a.size / 1024).toFixed(0)}KB)</span>
                            </a>
                          )
                        )}
                      </div>
                    )}

                    {/* enquete */}
                    {msg.poll && (() => {
                      const total = msg.poll.options.reduce((n, o) => n + o.votes.length, 0) || 1;
                      return (
                        <div className="mt-2 max-w-md space-y-1.5 rounded-xl border border-neon-cyan/30 bg-abyss/50 p-3">
                          <p className="font-display text-sm font-bold text-ink">{msg.poll.question}</p>
                          {msg.poll.options.map((o) => {
                            const pct = Math.round((o.votes.length / total) * 100);
                            const voted = sessionId ? o.votes.includes(sessionId) : false;
                            return (
                              <button
                                key={o.id}
                                onClick={() => votePoll(msg.id, o.id)}
                                className={`relative w-full overflow-hidden rounded-lg border px-3 py-1.5 text-left font-body text-xs transition-all ${
                                  voted ? "border-neon-cyan/60 text-ink" : "border-edge text-ink-dim hover:border-neon-cyan/40"
                                }`}
                              >
                                <span
                                  className="absolute inset-y-0 left-0 bg-neon-cyan/15 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                                <span className="relative flex justify-between">
                                  <span>{voted ? "✓ " : ""}{o.text}</span>
                                  <span>{pct}% ({o.votes.length})</span>
                                </span>
                              </button>
                            );
                          })}
                          <p className="font-body text-[10px] text-ink-dim/60">{total} voto(s)</p>
                        </div>
                      );
                    })()}

                    {/* reações */}
                    {msg.reactions.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {msg.reactions.map((r) => {
                          const mineReact = r.userIds.includes(sessionId ?? "");
                          return (
                            <button
                              key={r.emoji}
                              onClick={() => toggleReaction(msg.id, r.emoji)}
                              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 font-body text-xs transition-all ${
                                mineReact
                                  ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan"
                                  : "border-edge bg-panel-2/60 text-ink-dim hover:border-neon-cyan/40"
                              }`}
                            >
                              <EmojiText text={r.emoji} />
                              <span>{r.userIds.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* ações hover (HUD) */}
                  {hoverId === msg.id && editingId !== msg.id && (
                    <div className="absolute -top-4 right-2 z-20 flex items-center gap-0.5 rounded-xl border border-edge/80 bg-panel/95 px-1.5 py-1 shadow-[0_6px_18px_rgba(0,0,0,0.45)] backdrop-blur">
                      {QUICK_REACT.map((e) => (
                        <button
                          key={e}
                          onClick={() => toggleReaction(msg.id, e)}
                          className="grid h-7 w-7 place-items-center rounded-lg text-[15px] transition-all hover:scale-110 hover:bg-white/10"
                          title={`Reagir ${e}`}
                        >
                          {e}
                        </button>
                      ))}
                      <span className="mx-1 h-5 w-px bg-edge/80" />
                      <button onClick={() => setReactFor(reactFor === msg.id ? null : msg.id)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-dim transition-colors hover:bg-white/10 hover:text-ink" title="Mais reações">
                        <SmilePlus size={15} />
                      </button>
                      <button onClick={() => { setReplyTo(msg); setDraft(""); }} className="grid h-7 w-7 place-items-center rounded-lg text-ink-dim transition-colors hover:bg-white/10 hover:text-neon-cyan" title="Responder">
                        <Reply size={15} />
                      </button>
                      {mine && (
                        <button onClick={() => { setEditingId(msg.id); setEditDraft(msg.content); }} className="grid h-7 w-7 place-items-center rounded-lg text-ink-dim transition-colors hover:bg-white/10 hover:text-neon-lime" title="Editar">
                          <Pencil size={15} />
                        </button>
                      )}
                      <button onClick={() => togglePin(msg.id)} className={`grid h-7 w-7 place-items-center rounded-lg transition-colors hover:bg-white/10 ${msg.pinned ? "text-neon-amber" : "text-ink-dim hover:text-neon-amber"}`} title={msg.pinned ? "Desafixar" : "Fixar"}>
                        <Pin size={15} />
                      </button>
                      {canDelete && (
                        <button onClick={() => deleteMessage(msg.id)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-dim transition-colors hover:bg-white/10 hover:text-neon-red" title="Excluir">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* typing */}
      {typingName && (
        <div className="px-5 pb-1 font-body text-xs text-ink-dim">
          <span className="text-neon-cyan">{typingName.displayName}</span> está digitando
          <span className="ml-1 inline-flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-1 w-1 animate-bounce rounded-full bg-neon-cyan" style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </span>
        </div>
      )}

      {/* reply bar */}
      {replyTo && (
        <div className="mx-4 mb-1 flex items-center gap-2 rounded-lg border border-neon-cyan/30 bg-neon-cyan/5 px-3 py-1.5">
          <Reply size={13} className="text-neon-cyan" />
          <span className="font-body text-xs text-ink-dim">
            respondendo a <span className="text-neon-cyan">{users.find((u) => u.id === replyTo.authorId)?.displayName}</span>
          </span>
          <button onClick={() => setReplyTo(null)} className="ml-auto rounded p-0.5 text-ink-dim hover:text-neon-red"><X size={12} /></button>
        </div>
      )}

      {/* anexos pendentes */}
      {attachments.length > 0 && (
        <div className="mx-4 mb-1 flex flex-wrap gap-2">
          {attachments.map((a) => (
            <span key={a.id} className="flex items-center gap-1.5 rounded-lg border border-edge bg-panel-2 px-2 py-1 font-body text-[11px] text-ink-dim">
              <Paperclip size={11} className="text-neon-cyan" /> {a.name}
              <button onClick={() => setAttachments((x) => x.filter((y) => y.id !== a.id))} className="rounded p-0.5 text-neon-pink hover:bg-panel"><X size={10} /></button>
            </span>
          ))}
        </div>
      )}

      {/* mini composer de enquete */}
      {showPollComposer && (
        <div className="mx-4 mb-2 rounded-xl border border-neon-cyan/25 bg-panel/90 p-3 backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-neon-cyan/10 text-neon-cyan"><BarChart3 size={14} /></span>
              <p className="font-display text-[11px] font-bold tracking-widest text-ink uppercase">Nova enquete</p>
            </div>
            <button onClick={() => setShowPollComposer(false)} className="rounded p-1 text-ink-dim hover:bg-panel-2 hover:text-neon-red"><X size={14} /></button>
          </div>
          <input
            value={pollQ}
            onChange={(e) => setPollQ(e.target.value)}
            placeholder="Pergunta da enquete"
            className="neon-input mb-2 w-full rounded-lg px-3 py-2 font-body text-sm text-ink"
          />
          <div className="space-y-1.5">
            {pollOpts.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={opt}
                  onChange={(e) => setPollOpts((arr) => arr.map((v, idx) => idx === i ? e.target.value : v))}
                  placeholder={`Opção ${i + 1}`}
                  className="neon-input min-w-0 flex-1 rounded-lg px-3 py-1.5 font-body text-sm text-ink"
                />
                {pollOpts.length > 2 && (
                  <button onClick={() => setPollOpts((arr) => arr.filter((_, idx) => idx !== i))} className="rounded p-1 text-ink-dim hover:text-neon-red"><X size={13} /></button>
                )}
              </div>
            ))}
          </div>
          {pollErr && <p className="mt-2 font-body text-[11px] text-neon-red">{pollErr}</p>}
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              onClick={() => setPollOpts((arr) => arr.length >= 6 ? arr : [...arr, ""])}
              disabled={pollOpts.length >= 6}
              className="btn-ghost rounded-lg px-2.5 py-1.5 font-display text-[9px] font-bold tracking-widest uppercase disabled:opacity-40"
            >
              + opção
            </button>
            <div className="flex gap-2">
              <button onClick={() => { setShowPollComposer(false); setPollQ(""); setPollOpts(["", ""]); setPollErr(null); }} className="btn-ghost rounded-lg px-2.5 py-1.5 font-display text-[9px] font-bold tracking-widest uppercase">Cancelar</button>
              <button
                onClick={() => {
                  const opts = pollOpts.map((s) => s.trim()).filter(Boolean);
                  const err = createPoll(channel.id, pollQ.trim(), opts);
                  if (err) { setPollErr(err); return; }
                  setShowPollComposer(false); setPollQ(""); setPollOpts(["", ""]); setPollErr(null);
                }}
                className="btn-neon rounded-lg px-3 py-1.5 font-display text-[9px] font-bold tracking-widest uppercase"
              >
                Publicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* input */}
      <div className="border-t border-edge/60 bg-panel/60 px-4 py-3 backdrop-blur">
        <div className="relative flex items-center gap-3 rounded-xl border border-edge bg-abyss/70 px-4 py-2 transition-all focus-within:border-neon-cyan/60 focus-within:shadow-[0_0_16px_rgba(0,240,255,0.2)]">
          <span className="font-display text-lg text-neon-cyan">›</span>
          <input
            value={draft}
            onChange={(e) => {
              const v = e.target.value;
              setDraft(v);
              const m = /@([\w.-]*)$/.exec(v);
              setMentionQ(m ? m[1] : null);
              setMentionIdx(0);
              setSlashIdx(0);
            }}
            onKeyDown={(e) => {
              if (slashMode && slashCandidates.length) {
                if (e.key === "ArrowDown") { e.preventDefault(); setSlashIdx((i) => (i + 1) % slashCandidates.length); return; }
                if (e.key === "ArrowUp") { e.preventDefault(); setSlashIdx((i) => (i - 1 + slashCandidates.length) % slashCandidates.length); return; }
                if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
                  e.preventDefault();
                  pickSlash(slashCandidates[slashIdx]?.name ?? slashCandidates[0].name);
                  return;
                }
                if (e.key === "Escape") { setDraft(""); return; }
              }
              if (mentionQ !== null && mentionCandidates.length) {
                if (e.key === "ArrowDown") { e.preventDefault(); setMentionIdx((i) => (i + 1) % mentionCandidates.length); return; }
                if (e.key === "ArrowUp") { e.preventDefault(); setMentionIdx((i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length); return; }
                if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
                  e.preventDefault();
                  pickMention(mentionCandidates[mentionIdx]?.username ?? mentionCandidates[0].username);
                  return;
                }
                if (e.key === "Escape") { setMentionQ(null); return; }
              }
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
            }}
            placeholder={dmInfo ? `Mensagem para ${dmInfo.title}` : `Mensagem para #${channel.name}`}
            className="w-full bg-transparent font-body text-[15px] text-ink placeholder:text-ink-dim/50 focus:outline-none"
          />
          {slashMode && slashCandidates.length > 0 && (
            <div className="glass absolute bottom-12 left-0 z-50 w-[min(460px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-neon-cyan/20 p-1.5 shadow-2xl">
              <div className="flex items-center justify-between px-2 py-1.5">
                <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Comandos</p>
                <p className="font-body text-[10px] text-ink-dim/50">TAB para completar</p>
              </div>
              {slashCandidates.map((c: any, i: number) => (
                <button
                  key={c.id}
                  onMouseDown={(e) => { e.preventDefault(); pickSlash(c.name); }}
                  className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${i === slashIdx ? "bg-neon-cyan/12 ring-1 ring-neon-cyan/25" : "hover:bg-panel-2"}`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-edge bg-panel-2">
                    {c.botAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.botAvatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="font-display text-[11px] font-bold text-neon-purple">/</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[15px] font-bold tracking-wide text-neon-cyan">/{c.name}</span>
                      {c.usage && <span className="truncate font-mono text-[10px] text-ink-dim/50">{c.usage}</span>}
                    </div>
                    {c.description ? (
                      <p className="truncate font-body text-[11px] text-ink-dim/70">{c.description}</p>
                    ) : (
                      <p className="truncate font-body text-[11px] text-ink-dim/40">Sem descrição</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-md bg-panel-2 px-2 py-1 font-body text-[10px] text-ink-dim/70">{c.botName}</span>
                </button>
              ))}
            </div>
          )}
          {mentionQ !== null && mentionCandidates.length > 0 && (
            <div className="glass absolute bottom-12 left-0 z-50 w-64 rounded-xl p-1.5">
              <p className="px-2 py-1 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Membros</p>
              {mentionCandidates.map((u, i) => (
                <button
                  key={u.id}
                  onMouseDown={(e) => { e.preventDefault(); pickMention(u.username); }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors ${
                    i === mentionIdx ? "bg-neon-cyan/15 text-ink" : "text-ink-dim hover:bg-panel-2"
                  }`}
                >
                  <Avatar user={u} size={22} />
                  <span className="min-w-0 flex-1 truncate font-body text-sm" style={{ color: u.color }}>
                    {u.displayName}
                  </span>
                  <span className="font-body text-[10px] text-ink-dim">@{u.username}</span>
                </button>
              ))}
            </div>
          )}
          <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
          <button
            onClick={() => setShowEmoji((v) => !v)}
            className={`rounded-lg p-1.5 transition-colors ${showEmoji ? "bg-neon-cyan/15 text-neon-cyan" : "text-ink-dim hover:bg-panel-2 hover:text-ink"}`}
            title="Emojis"
          >
            <Smile size={17} />
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-lg p-1.5 text-ink-dim transition-colors hover:bg-panel-2 hover:text-ink"
            title="Anexar arquivo, foto, GIF ou link"
          >
            <Paperclip size={17} />
          </button>
          <button
            onClick={toggleRecord}
            className={`rounded-lg p-1.5 transition-colors ${recording ? "bg-neon-pink/20 text-neon-pink" : "text-ink-dim hover:bg-panel-2 hover:text-ink"}`}
            title={recording ? "Parar gravação" : "Mensagem por voz"}
          >
            <Mic size={17} />
          </button>
          <div className="relative">
            <button
              onClick={() => { setShowPlus((v) => !v); setShowPollComposer(false); }}
              className={`grid h-8 w-8 place-items-center rounded-lg border transition-all ${showPlus ? "border-neon-cyan/60 bg-neon-cyan/10 text-neon-cyan" : "border-edge bg-panel-2/60 text-ink-dim hover:border-neon-cyan/40 hover:text-neon-cyan"}`}
              title="Mais a??es"
            >
              <Plus size={16} className={`transition-transform ${showPlus ? "rotate-45" : ""}`} />
            </button>
            {showPlus && (
              <div className="glass absolute bottom-10 left-0 z-40 w-52 rounded-xl p-1.5">
                <p className="px-2 py-1 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">A??es</p>
                <button
                  onMouseDown={(e) => { e.preventDefault(); setShowPollComposer(true); setShowPlus(false); }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-panel-2"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-md bg-neon-cyan/10 text-neon-cyan"><BarChart3 size={15} /></span>
                  <div>
                    <p className="font-body text-sm text-ink">Criar enquete</p>
                    <p className="font-body text-[10px] text-ink-dim">pergunta + op??es</p>
                  </div>
                </button>
              </div>
            )}
          </div>
          <button
            onClick={submit}
            disabled={(!draft.trim() && !attachments.length) || isMuted}
            className="btn-neon rounded-lg px-4 py-1.5 font-display text-xs font-bold tracking-widest uppercase disabled:cursor-not-allowed disabled:opacity-30 disabled:shadow-none"
          >
            Enviar
          </button>
          {showEmoji && (
            <EmojiPicker
              onPick={(e) => {
                setDraft((d) => d + e);
                setShowEmoji(false);
              }}
              onClose={() => setShowEmoji(false)}
            />
          )}
          {reactFor && (
            <div className="absolute bottom-14 left-16 z-30 rounded-xl border border-edge bg-panel/95 p-2 shadow-2xl backdrop-blur">
              <div className="grid grid-cols-8 gap-0.5">
                {["❤️","😂","⚡","🔥","💯","👀","🎉","😎","😭","🤔","👍","👎","🚀","💀","🗿","✨"].map((e) => (
                  <button
                    key={e}
                    onClick={() => { toggleReaction(reactFor, e); setReactFor(null); }}
                    className="rounded p-1 text-lg hover:bg-panel-2"
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {me && (
          <div className="mt-1.5 flex items-center justify-between px-1">
            <p className="font-body text-[11px] text-ink-dim/60">
              {dmInfo ? "mensagem direta" : `transmitindo em #${channel.name}`} •{" "}
              <span style={{ color: me.color }}>{me.displayName}</span>
            </p>
            {server && (
              <button
                onClick={() => toggleMute(channel.id)}
                className={`font-body text-[10px] font-bold tracking-widest uppercase transition-colors ${isMuted ? "text-neon-amber" : "text-ink-dim/50 hover:text-ink-dim"}`}
              >
                {isMuted ? <span className="inline-flex items-center gap-1"><VolumeX size={10} /> ativar notificações</span> : "silenciar canal"}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
