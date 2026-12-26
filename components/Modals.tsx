"use client";

import { useEffect, useRef, useState } from "react";
import { useStore, publicId } from "@/lib/store";
import { levelInfo } from "@/lib/levels";
import { BANNERS } from "@/lib/banners";

const BANNER_PRESETS = ["void", "chrome", "ocean", "crimson"] as const;
const isBannerImage = (v: string) => v.startsWith("data:") || v.startsWith("http") || v.startsWith("/");
const bannerStyle = (v: string): Record<string, string> =>
  isBannerImage(v)
    ? { backgroundImage: `url(${v})`, backgroundSize: "cover", backgroundPosition: "center" }
    : { background: BANNERS[v]?.css ?? BANNERS.void.css };

const uiPrompt = (title: string, placeholder = "", initial = "") =>
  new Promise<string | null>((resolve) => {
    if (typeof document === "undefined") return resolve(null);
    const o = document.createElement("div");
    o.className = "fixed inset-0 z-[300] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm";
    o.innerHTML = `<div style="width:100%;max-width:420px;border-radius:16px;border:1px solid #2a2a2f;background:#121216;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.6)"><p style="margin:0 0 12px;font:700 12px/1.2 sans-serif;letter-spacing:.12em;color:#e8e8e8;text-transform:uppercase">${title}</p><input id="__p" placeholder="${placeholder}" value="${initial}" style="width:100%;border-radius:10px;border:1px solid #333;background:#0b0b0d;color:#f2f2f2;padding:10px 12px;outline:none"/><div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px"><button id="__c" style="border-radius:10px;border:1px solid #333;background:transparent;color:#bbb;padding:8px 12px;font:700 10px sans-serif;letter-spacing:.1em">CANCELAR</button><button id="__o" style="border-radius:10px;border:1px solid #35d0ff66;background:#35d0ff18;color:#7ee7ff;padding:8px 12px;font:700 10px sans-serif;letter-spacing:.1em">OK</button></div></div>`;
    document.body.appendChild(o);
    const inp = o.querySelector<HTMLInputElement>("#__p")!;
    const close = (v: string | null) => { o.remove(); resolve(v); };
    o.querySelector("#__c")!.addEventListener("click", () => close(null));
    o.querySelector("#__o")!.addEventListener("click", () => close(inp.value));
    o.addEventListener("click", (e) => { if (e.target === o) close(null); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") close(inp.value); if (e.key === "Escape") close(null); });
    setTimeout(() => inp.focus(), 20);
  });
import {
  THEMES, applyTheme, getTheme, canUseTheme, allThemes, themeById,
  getCustomThemes, saveCustomThemes, applyDensity, getDensity, sanitizeTheme,
} from "@/lib/themes";
import { activeVipTier } from "@/lib/vip";
import { BACKGROUNDS } from "@/lib/backgrounds";
import { Globe, ImagePlus, VolumeX, X } from "lucide-react";
import { RolesEditor } from "./RolesModal";
import type { Channel, Server } from "@/lib/types";

export function Modal({
  title,
  onClose,
  children,
  wide,
  xl,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  xl?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`glass max-h-[88vh] overflow-y-auto rounded-2xl p-6 ${xl ? "w-full max-w-5xl" : wide ? "w-full max-w-2xl" : "w-full max-w-sm"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-sm font-black tracking-[0.25em] text-neon-cyan uppercase">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-ink-dim transition-colors hover:bg-neon-red/10 hover:text-neon-red"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputCls = "neon-input w-full rounded-lg px-4 py-2.5 font-body text-base text-ink";
const labelCls = "mb-1 block font-body text-xs font-semibold tracking-widest text-ink-dim uppercase";
const btnCls = "btn-neon w-full rounded-xl py-2.5 font-display text-xs font-bold tracking-[0.25em] uppercase";

/* ---------------- criar grupo ---------------- */

export function CreateServerModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, opts: { public: boolean; banner: string; background?: string; description: string; logo: string | null }) => void;
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [banner, setBanner] = useState("void");
  const [background, setBackground] = useState<string | undefined>(undefined);
  const [logo, setLogo] = useState<string | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  const onLogoFile = (f?: File) => {
    if (!f) return;
    if (f.size > 1024 * 1024) return;
    const r = new FileReader();
    r.onload = () => setLogo(String(r.result));
    r.readAsDataURL(f);
  };

  return (
    <Modal title="Criar comunidade" onClose={onClose} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onCreate(name.trim(), { public: isPublic, banner, background, description: desc.trim(), logo });
          onClose();
        }}
        className="space-y-4"
      >
        <div className="flex gap-3">
          <div className="flex-1">
            <label className={labelCls}>Nome da comunidade</label>
            <input autoFocus className={inputCls} placeholder="ex: SQUAD NEON" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Logo</label>
            <button
              type="button"
              onClick={() => logoRef.current?.click()}
              className="relative flex h-[42px] w-[42px] items-center justify-center overflow-hidden rounded-xl border border-dashed border-edge bg-abyss/60 text-ink-dim transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
              title="Enviar logo (imagem)"
            >
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt="logo" className="h-full w-full object-cover" />
              ) : (
                <ImagePlus size={16} />
              )}
            </button>
            <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => onLogoFile(e.target.files?.[0])} />
            {logo && (
              <button type="button" onClick={() => setLogo(null)} className="mt-1 flex items-center gap-1 font-body text-[10px] text-ink-dim hover:text-neon-red">
                <X size={10} /> remover
              </button>
            )}
          </div>
        </div>

        <div>
          <label className={labelCls}>Descrição</label>
          <input className={inputCls} placeholder="sobre o que é essa comunidade" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={200} />
        </div>

        <div>
          <label className={labelCls}>Banner</label>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {BANNER_PRESETS.map((key) => {
              const b = BANNERS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBanner(key)}
                  className={`h-10 rounded-lg transition-all ${banner === key ? "ring-2 ring-neon-cyan scale-[1.04]" : "opacity-70 hover:opacity-100"}`}
                  style={{ background: b.css }}
                  title={b.label}
                />
              );
            })}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <label className="btn-ghost cursor-pointer rounded-lg px-3 py-1.5 font-display text-[9px] font-bold tracking-widest uppercase">
              Banner personalizado
              <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = new FileReader();
                r.onload = () => { if (typeof r.result === "string") setBanner(r.result); };
                r.readAsDataURL(f);
              }} />
            </label>
            {isBannerImage(banner) && <button type="button" onClick={() => setBanner("void")} className="font-body text-[10px] text-neon-red hover:underline">remover imagem</button>}
          </div>
          {isBannerImage(banner) && <div className="mt-2 h-16 overflow-hidden rounded-lg border border-edge" style={bannerStyle(banner) as any} />}
        </div>

        <div>
          <label className={labelCls}>Fundo do chat</label>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(BACKGROUNDS).map(([key, b]) => (
              <button
                key={key}
                type="button"
                onClick={() => setBackground(key === "none" ? undefined : key)}
                className={`rounded-lg border px-2 py-2 font-body text-[11px] transition-all ${
                  (background ?? "none") === key ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsPublic((v) => !v)}
          className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 transition-all ${
            isPublic ? "border-neon-lime/50 bg-neon-lime/10" : "border-edge bg-abyss/50"
          }`}
        >
          <span className="flex items-center gap-2 font-body text-sm text-ink">
            <Globe size={14} className="text-neon-lime" /> Servidor público (visível na descoberta)
          </span>
          <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${isPublic ? "bg-neon-lime" : "bg-edge"}`}>
            <span className={`block h-4 w-4 rounded-full bg-void transition-transform ${isPublic ? "translate-x-4" : ""}`} />
          </span>
        </button>
        <button type="submit" className={btnCls}>Criar comunidade</button>
      </form>
    </Modal>
  );
}

/* ---------------- criar canal ---------------- */

export function CreateChannelModal({
  serverName,
  onClose,
  onCreate,
}: {
  serverName: string;
  onClose: () => void;
  onCreate: (name: string, type: "text" | "voice" | "forum" | "announcement" | "stage") => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"text" | "voice" | "forum" | "announcement" | "stage">("text");
  return (
    <Modal title={`Novo canal em ${serverName}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onCreate(name.trim().toLowerCase().replace(/\s+/g, "-"), type);
          onClose();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {(
            [
              { id: "text", label: "Texto #" },
              { id: "announcement", label: "Avisos" },
              { id: "voice", label: "Voz" },
              { id: "stage", label: "Palco" },
              { id: "forum", label: "Fórum" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`rounded-xl border px-2 py-2.5 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                type === t.id ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan glow-cyan" : "border-edge text-ink-dim hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div>
          <label className={labelCls}>Nome do canal</label>
          <input autoFocus className={inputCls} placeholder={type === "voice" ? "ex: sala-de-voz" : "ex: geral, memes"} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit" className={btnCls}>Criar canal</button>
      </form>
    </Modal>
  );
}

/* ---------------- editar canal ---------------- */

export function ChannelEditModal({
  channel,
  roles = [],
  categories = [],
  onClose,
  onSave,
  onDelete,
}: {
  channel: Channel;
  roles?: { id: string; name: string; color: string }[];
  categories?: { id: string; name: string }[];
  onClose: () => void;
  onSave: (name: string, topic: string, priv: boolean, allowedRoleIds: string[], extra?: { slowmode?: number; categoryId?: string | null; icon?: string }) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(channel.name);
  const [topic, setTopic] = useState(channel.topic);
  const [priv, setPriv] = useState(!!channel.private);
  const [allowed, setAllowed] = useState<string[]>(channel.allowedRoleIds ?? []);
  const [slowmode, setSlowmode] = useState(channel.slowmode ?? 0);
  const [categoryId, setCategoryId] = useState<string>(channel.categoryId ?? "");
  const [icon, setIcon] = useState(channel.icon ?? "");
  const toggleRole = (id: string) =>
    setAllowed((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  return (
    <Modal title={`Editar #${channel.name}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onSave(name.trim().toLowerCase().replace(/\s+/g, "-"), topic.trim(), priv, allowed, {
            slowmode: Math.max(0, Math.min(21600, Math.floor(Number(slowmode) || 0))),
            categoryId: categoryId || null,
            icon: icon.trim().slice(0, 4),
          });
          onClose();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Categoria</label>
            <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Sem categoria</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Ícone (emoji)</label>
            <input className={inputCls} value={icon} maxLength={4} onChange={(e) => setIcon(e.target.value)} placeholder="💬" />
          </div>
        </div>
        <div>
          <label className={labelCls}>Slowmode (segundos entre mensagens)</label>
          <input
            type="number"
            min={0}
            max={21600}
            className={inputCls}
            value={slowmode}
            onChange={(e) => setSlowmode(Number(e.target.value))}
          />
          <p className="mt-1 font-body text-[10px] text-ink-dim/60">0 = desligado · máximo 21600 (6h)</p>
        </div>
        <div>
          <label className={labelCls}>Nome</label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Tópico</label>
          <input className={inputCls} placeholder="sobre o que é esse canal" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={100} />
        </div>
        <div className="rounded-xl border border-edge bg-abyss/40 p-3">
          <label className="flex cursor-pointer items-center gap-2 font-body text-xs text-ink">
            <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} className="accent-neon-cyan" />
            Canal privado — só cargos permitidos (e o dono) veem
          </label>
          {priv && (
            <div className="mt-2 space-y-1">
              <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Cargos com acesso</p>
              {roles.length === 0 ? (
                <p className="font-body text-[11px] text-ink-dim/60">nenhum cargo criado ainda</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {roles.map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => toggleRole(r.id)}
                      className={`rounded-md border px-2 py-1 font-display text-[9px] font-bold tracking-widest uppercase transition-all ${
                        allowed.includes(r.id) ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                      }`}
                      style={allowed.includes(r.id) ? { borderColor: r.color, color: r.color, background: `${r.color}22` } : undefined}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <button type="submit" className={btnCls}>Salvar</button>
        <button
          type="button"
          onClick={() => { onDelete(); onClose(); }}
          className="w-full rounded-xl border border-neon-red/40 py-2.5 font-display text-xs font-bold tracking-widest text-neon-red uppercase transition-colors hover:bg-neon-red/10"
        >
          Excluir canal
        </button>
      </form>
    </Modal>
  );
}

/* ---------------- evento ---------------- */

export function EventModal({
  serverName,
  onClose,
  onCreate,
}: {
  serverName: string;
  onClose: () => void;
  onCreate: (ev: { name: string; description: string; datetime: string; location: string }) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [datetime, setDatetime] = useState("");
  const [location, setLocation] = useState("");
  return (
    <Modal title={`Novo evento — ${serverName}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !datetime) return;
          onCreate({ name: name.trim(), description: description.trim(), datetime, location: location.trim() });
          onClose();
        }}
        className="space-y-3"
      >
        <div>
          <label className={labelCls}>Nome do evento</label>
          <input autoFocus className={inputCls} placeholder="Noite de jogos" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Descrição</label>
          <textarea className={`${inputCls} resize-none`} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Data e hora</label>
          <input type="datetime-local" className={inputCls} value={datetime} onChange={(e) => setDatetime(e.target.value)} required />
        </div>
        <div>
          <label className={labelCls}>Local (canal de voz)</label>
          <input className={inputCls} placeholder="sala-de-voz" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
        <button type="submit" className={btnCls}>Agendar evento</button>
      </form>
    </Modal>
  );
}

/* ---------------- descoberta ---------------- */

export function DiscoverModal({ onClose }: { onClose: () => void }) {
  const servers = useStore((s) => s.servers);
  const sessionId = useStore((s) => s.sessionId);
  const joinPublic = useStore((s) => s.joinPublic);
  const joinByCode = useStore((s) => s.joinByCode);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const discoverable = servers.filter(
    (s) => s.public && sessionId && !s.memberIds.includes(sessionId)
  );

  return (
    <Modal title="Descobrir grupos" onClose={onClose} wide>
      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            className={`${inputCls} flex-1`}
            placeholder="Código ou link de convite…"
            value={code}
            onChange={(e) => { setCode(e.target.value); setMsg(null); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && code.trim()) {
                const err = joinByCode(code);
                setMsg(err ?? "Entrou no servidor! ✓");
                if (!err) setCode("");
              }
            }}
          />
          <button
            onClick={() => {
              if (!code.trim()) return;
              const err = joinByCode(code);
              setMsg(err ?? "Entrou no servidor! ✓");
              if (!err) setCode("");
            }}
            className="btn-neon shrink-0 rounded-xl px-4 font-display text-[10px] font-bold tracking-widest uppercase"
          >
            Entrar
          </button>
        </div>
        {msg && <p className={`font-body text-sm ${msg.includes("✓") ? "text-neon-lime" : "text-neon-red"}`}>{msg}</p>}

        <div>
          <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Servidores públicos
          </p>
          {discoverable.length === 0 && (
            <p className="py-4 text-center font-body text-xs text-ink-dim/60">
              nenhum servidor público disponível — crie um grupo público!
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {discoverable.map((s) => (
              <div key={s.id} className="glass overflow-hidden rounded-xl">
                <div className="h-14" style={bannerStyle(s.banner) as any} />
                <div className="flex items-center gap-3 p-3 pt-0">
                <span className="-mt-4 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-panel bg-panel-2 font-display text-lg">
                  {s.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logo} alt={s.name} className="h-full w-full object-cover" />
                  ) : (
                    s.name.charAt(0).toUpperCase()
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-ink">{s.name}</p>
                  <p className="truncate font-body text-[11px] text-ink-dim">
                    {s.memberIds.length} membros {s.description && `• ${s.description}`}
                  </p>
                </div>
                <button
                  onClick={() => { joinPublic(s.id); }}
                  className="btn-ghost shrink-0 rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase"
                >
                  Entrar
                </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- settings do servidor ---------------- */

/* ---------------- painel de moderação ---------------- */

function ModerationPanel({ server, canManage }: { server: Server; canManage: boolean }) {
  const users = useStore((s) => s.users);
  const timeoutMember = useStore((s) => s.timeoutMember);
  const warnMember = useStore((s) => s.warnMember);
  const clearMessages = useStore((s) => s.clearMessages);
  const setModeration = useStore((s) => s.setModeration);
  const channels = useStore((s) => s.channels);
  const [words, setWords] = useState((server.moderation?.bannedWords ?? []).join(", "));
  const [msg, setMsg] = useState<string | null>(null);
  const mod = server.moderation ?? {};

  const saveWords = () => {
    const err = setModeration(server.id, { bannedWords: words.split(",").map((w) => w.trim()).filter(Boolean) });
    setMsg(err ?? "Filtro de palavras salvo");
  };

  const members = server.memberIds
    .filter((id) => id !== server.ownerId)
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u);

  return (
    <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
      {msg && <p className="font-body text-[11px] text-neon-cyan">{msg}</p>}

      <div className="rounded-xl border border-edge bg-abyss/40 p-3">
        <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Auto-moderação</p>
        <label className="mb-1 block font-body text-[10px] text-ink-dim">Palavras proibidas (separadas por vírgula)</label>
        <div className="flex gap-2">
          <input className={inputCls} value={words} disabled={!canManage} onChange={(e) => setWords(e.target.value)} placeholder="palavra1, palavra2" />
          <button type="button" onClick={saveWords} disabled={!canManage} className="btn-ghost shrink-0 rounded-lg px-3 font-display text-[10px] font-bold tracking-widest uppercase disabled:opacity-40">Salvar</button>
        </div>
        <div className="mt-3 space-y-1.5">
          {([
            ["blockLinks", "Bloquear links de membros comuns"],
            ["antiSpam", "Anti-spam (6 msgs/5s)"],
            ["antiMentionSpam", "Proteção contra menções em massa"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 font-body text-xs text-ink">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={!!mod[key]}
                onChange={(e) => {
                  const err = setModeration(server.id, { [key]: e.target.checked });
                  setMsg(err ?? "Moderação atualizada");
                }}
                className="accent-neon-cyan"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-edge bg-abyss/40 p-3">
        <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Membros</p>
        <div className="space-y-1.5">
          {members.map((u) => {
            const until = server.timeouts?.[u.id] ?? 0;
            const timed = until > Date.now();
            return (
              <div key={u.id} className="flex items-center gap-2 rounded-lg border border-edge/60 bg-panel-2/40 px-2 py-1.5">
                <span className="min-w-0 flex-1 truncate font-body text-xs text-ink">{u.displayName}</span>
                {timed && <span className="rounded bg-neon-amber/15 px-1.5 py-0.5 font-body text-[9px] text-neon-amber">timeout</span>}
                {canManage && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await uiPrompt("Motivo do aviso", "Ex.: spam, flood, desrespeito...");
                        if (r === null) return;
                        const err = warnMember(server.id, u.id, r);
                        setMsg(err ?? `Aviso aplicado em ${u.displayName}`);
                      }}
                      className="rounded border border-edge px-2 py-0.5 font-body text-[10px] text-ink-dim hover:text-neon-amber"
                    >
                      Avisar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const m = await uiPrompt("Minutos de timeout", "Ex.: 10", "10");
                        if (!m) return;
                        const r = await uiPrompt("Motivo do timeout", "Ex.: flood") ?? "";
                        const err = timeoutMember(server.id, u.id, Number(m), r);
                        setMsg(err ?? `${u.displayName} silenciado por ${m} min`);
                      }}
                      className="rounded border border-edge px-2 py-0.5 font-body text-[10px] text-ink-dim hover:text-neon-red"
                    >
                      Timeout
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-edge bg-abyss/40 p-3">
        <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Limpar mensagens</p>
        <div className="flex flex-wrap items-center gap-2">
          {channels.filter((c) => c.serverId === server.id && (c.type === "text" || !c.type)).slice(0, 6).map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={!canManage}
              onClick={async () => {
                const n = await uiPrompt(`Limpar mensagens em #${c.name}`, "Quantidade (1-200)", "50");
                if (!n) return;
                const err = clearMessages(c.id, Number(n));
                setMsg(err ?? `Mensagens limpas em #${c.name}`);
              }}
              className="btn-ghost rounded-lg px-2 py-1 font-body text-[11px] disabled:opacity-40"
            >
              #{c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-edge bg-abyss/40 p-3">
        <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Histórico de punições</p>
        {(server.punishments ?? []).length === 0 ? (
          <p className="font-body text-[11px] text-ink-dim/60">Nenhuma punição registrada.</p>
        ) : (
          <div className="space-y-1">
            {(server.punishments ?? []).slice(0, 40).map((p) => {
              const target = users.find((u) => u.id === p.userId);
              const modu = users.find((u) => u.id === p.modId);
              return (
                <div key={p.id} className="rounded-lg border border-edge/60 bg-panel-2/40 px-2 py-1.5 font-body text-[11px] text-ink-dim">
                  <span className="font-semibold text-ink">{p.type.toUpperCase()}</span> · {target?.displayName ?? "?"} · por {modu?.displayName ?? "?"}
                  {p.reason ? ` — ${p.reason}` : ""}
                  <span className="ml-1 text-ink-dim/50">{new Date(p.ts).toLocaleString("pt-BR")}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function ServerSettingsModal({ server, onClose }: { server: Server; onClose: () => void }) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const updateServer = useStore((s) => s.updateServer);
  const createInvite = useStore((s) => s.createInvite);
  const revokeInvite = useStore((s) => s.revokeInvite);
  const unbanMember = useStore((s) => s.unbanMember);
  const kickMember = useStore((s) => s.kickMember);
  const banMember = useStore((s) => s.banMember);
  const toggleMemberRole = useStore((s) => s.toggleMemberRole);
  const deleteServer = useStore((s) => s.deleteServer);
  const leaveServer = useStore((s) => s.leaveServer);
  const transferOwnership = useStore((s) => s.transferOwnership);
  const setServerTag = useStore((s) => s.setServerTag);

  const [tab, setTab] = useState<"geral" | "convites" | "membros" | "cargos" | "moderacao" | "audit" | "perigo">("geral");
  const [name, setName] = useState(server.name);
  const [desc, setDesc] = useState(server.description);
  const [banner, setBanner] = useState(server.banner);
  const [background, setBackground] = useState<string | undefined>(server.background);
  const [logo, setLogo] = useState<string | null>(server.logo ?? null);
  const [rules, setRules] = useState(server.rules ?? "");
  const [welcomeMessage, setWelcomeMessage] = useState(server.welcomeMessage ?? "");
  const logoRef = useRef<HTMLInputElement>(null);
  const [isPublic, setIsPublic] = useState(server.public);
  const [copied, setCopied] = useState<string | null>(null);
  const [customCode, setCustomCode] = useState("");
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [inviteMaxUses, setInviteMaxUses] = useState("");
  const [inviteExpireHours, setInviteExpireHours] = useState("0");
  const [tagColor, setTagColor] = useState(server.tagColor ?? "#22d3ee");
  const [tagEmoji, setTagEmoji] = useState(server.tagEmoji ?? "");
  const [transferTo, setTransferTo] = useState("");
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const [confirmDeleteServer, setConfirmDeleteServer] = useState(false);

  const onLogoFile = (f?: File) => {
    if (!f || f.size > 1024 * 1024) return;
    const r = new FileReader();
    r.onload = () => setLogo(String(r.result));
    r.readAsDataURL(f);
  };

  const isGod = users.find((u) => u.id === sessionId)?.isOwner === true;
  const isOwner = server.ownerId === sessionId || isGod;
  const inviteUrl = (code: string) =>
    `${typeof window !== "undefined" ? window.location.origin : ""}/invite/${code}`;
  const tabs: { id: typeof tab; label: string }[] = [
    { id: "geral", label: "Geral" },
    { id: "convites", label: `Convites (${server.invites.length})` },
    { id: "membros", label: `Membros (${server.memberIds.length})` },
    { id: "cargos", label: `Cargos (${server.roles.length})` },
    { id: "moderacao", label: "Moderação" },
    { id: "audit", label: "Auditoria" },
    { id: "perigo", label: "Perigo" },
  ];

  const memberList = server.memberIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u)
    .sort((a, b) =>
      a.id === server.ownerId ? -1 : b.id === server.ownerId ? 1 : a.displayName.localeCompare(b.displayName)
    );

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  };

  const save = () => {
    updateServer(server.id, { name: name.trim() || server.name, description: desc.trim(), banner, background, logo, public: isPublic, rules: rules.trim(), welcomeMessage: welcomeMessage.trim() });
  };

  return (
    <Modal title={`Configurações — ${server.name}`} onClose={onClose} wide>
      <div className="flex gap-4">
        <nav className="flex w-36 shrink-0 flex-col gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-2 text-left font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                tab === t.id ? "btn-neon" : "text-ink-dim hover:bg-edge/40 hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 flex-1">
      {tab === "geral" && (
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Nome do grupo</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} disabled={!isOwner} />
          </div>
          <div>
            <label className={labelCls}>Descrição</label>
            <textarea className={`${inputCls} resize-none`} rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} disabled={!isOwner} maxLength={200} />
          </div>
          <div>
            <label className={labelCls}>Mensagem de boas-vindas</label>
            <textarea className={`${inputCls} resize-none`} rows={2} value={welcomeMessage} onChange={(e) => setWelcomeMessage(e.target.value)} disabled={!isOwner} maxLength={300} placeholder="Ex.: Bem-vindo ao servidor! Leia as regras." />
          </div>
          <div>
            <label className={labelCls}>Regras da comunidade</label>
            <textarea className={`${inputCls} resize-none`} rows={4} value={rules} onChange={(e) => setRules(e.target.value)} disabled={!isOwner} maxLength={2000} placeholder="Uma regra por linha..." />
          </div>
          <div>
            <label className={labelCls}>Banner do servidor</label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {BANNER_PRESETS.map((key) => {
                const b = BANNERS[key];
                return (
                  <button
                    key={key}
                    onClick={() => isOwner && setBanner(key)}
                    disabled={!isOwner}
                    className={`h-10 rounded-lg transition-all ${banner === key ? "ring-2 ring-neon-cyan scale-[1.04]" : "opacity-70 hover:opacity-100"} ${!isOwner ? "cursor-not-allowed" : ""}`}
                    style={{ background: b.css }}
                    title={b.label}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <label className={`btn-ghost rounded-lg px-3 py-1.5 font-display text-[9px] font-bold tracking-widest uppercase ${isOwner ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}>
                Banner personalizado
                <input type="file" accept="image/*" className="hidden" disabled={!isOwner} onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => { if (typeof r.result === "string") setBanner(r.result); };
                  r.readAsDataURL(f);
                }} />
              </label>
              {isOwner && isBannerImage(banner) && <button type="button" onClick={() => setBanner("void")} className="font-body text-[10px] text-neon-red hover:underline">remover imagem</button>}
            </div>
            {isBannerImage(banner) && <div className="mt-2 h-16 overflow-hidden rounded-lg border border-edge" style={bannerStyle(banner) as any} />}
          </div>
          <div>
            <label className={labelCls}>Fundo do chat</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(BACKGROUNDS).map(([key, b]) => (
                <button
                  key={key}
                  type="button"
                  disabled={!isOwner}
                  onClick={() => isOwner && setBackground(key === "none" ? undefined : key)}
                  className={`rounded-lg border px-2 py-2 font-body text-[11px] transition-all ${
                    (background ?? "none") === key ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                  } ${!isOwner ? "opacity-50" : ""}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>Logo do servidor</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!isOwner}
                onClick={() => logoRef.current?.click()}
                className={`relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-dashed transition-colors ${
                  logo ? "border-edge" : "border-edge bg-abyss/60 text-ink-dim hover:border-neon-cyan/50 hover:text-neon-cyan"
                } ${!isOwner ? "cursor-not-allowed opacity-50" : ""}`}
                title="Enviar logo (imagem)"
              >
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="logo" className="h-full w-full object-cover" />
                ) : (
                  <ImagePlus size={18} />
                )}
              </button>
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => onLogoFile(e.target.files?.[0])} />
              {logo && isOwner && (
                <button type="button" onClick={() => setLogo(null)} className="flex items-center gap-1 font-body text-[11px] text-ink-dim hover:text-neon-red">
                  <X size={11} /> remover logo
                </button>
              )}
              <span className="font-body text-[10px] text-ink-dim/60">aparece no menu de servidores</span>
            </div>
          </div>
          <div>
            <label className={labelCls}>Emojis do servidor</label>
            <ServerEmojiManager serverId={server.id} canManage={isOwner} />
          </div>
          {(() => {
            const lvl = levelInfo(server.level);
            const tagLocked = (server.level ?? 0) < 2;
            return (
              <div className="rounded-xl border border-edge bg-abyss/40 px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="font-body text-xs font-bold tracking-widest text-ink-dim uppercase">Nível do servidor</p>
                  <span className="font-display text-xs font-bold text-neon-cyan">
                    L{lvl.level} — {lvl.label}
                  </span>
                </div>
                <div className="mt-2 flex gap-4 font-body text-[11px] text-ink-dim">
                  <span>clutch impulse <b className="text-ink">{server.impulse ?? 0}/{lvl.impulseMax}</b></span>
                  <span>emojis <b className="text-ink">{lvl.emojiMax}</b></span>
                </div>
                <div className="mt-3 border-t border-edge/50 pt-3">
                  <label className={labelCls}>
                    Tag de clã {tagLocked && <span className="normal-case text-ink-dim/50">(desbloqueia no nível 2)</span>}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      className={`${inputCls} w-32 font-mono uppercase`}
                      placeholder="CLÃ"
                      maxLength={5}
                      disabled={!isOwner || tagLocked}
                      defaultValue={server.tag ?? ""}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== (server.tag ?? "")) setServerTag(server.id, v, tagColor, tagEmoji);
                      }}
                    />
                    <input
                      type="color"
                      value={tagColor}
                      disabled={!isOwner || tagLocked}
                      onChange={(e) => {
                        setTagColor(e.target.value);
                        if (server.tag) setServerTag(server.id, server.tag, e.target.value, tagEmoji);
                      }}
                      className="h-9 w-10 cursor-pointer rounded-lg border border-edge bg-abyss/60"
                      title="Cor da tag"
                    />
                    <input
                      className={`${inputCls} w-16 text-center`}
                      placeholder="🔥"
                      maxLength={4}
                      disabled={!isOwner || tagLocked}
                      value={tagEmoji}
                      onChange={(e) => {
                        setTagEmoji(e.target.value);
                        if (server.tag) setServerTag(server.id, server.tag, tagColor, e.target.value);
                      }}
                      title="Emoji da tag"
                    />
                    <button
                      onClick={() => setServerTag(server.id, "")}
                      disabled={!isOwner || tagLocked || !server.tag}
                      className="btn-ghost rounded-lg px-3 font-display text-[10px] font-bold tracking-widest uppercase disabled:opacity-40"
                    >
                      remover
                    </button>
                  </div>
                  <p className="mt-1 font-body text-[10px] text-ink-dim/60">
                    aparece ao lado do nome dos membros em qualquer servidor — máx 5 caracteres, cor e emoji próprios
                  </p>
                </div>
              </div>
            );
          })()}
          <button
            type="button"
            onClick={() => setIsPublic((v) => !v)}
            disabled={!isOwner}
            className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 transition-all ${isPublic ? "border-neon-lime/50 bg-neon-lime/10" : "border-edge bg-abyss/50"} ${!isOwner ? "opacity-50" : ""}`}
          >
            <span className="flex items-center gap-2 font-body text-sm text-ink"><Globe size={14} className="text-neon-lime" /> Servidor público</span>
            <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${isPublic ? "bg-neon-lime" : "bg-edge"}`}>
              <span className={`block h-4 w-4 rounded-full bg-void transition-transform ${isPublic ? "translate-x-4" : ""}`} />
            </span>
          </button>
          {isOwner && <button onClick={save} className={btnCls}>Salvar alterações</button>}
        </div>
      )}

      {tab === "convites" && (
        <div className="space-y-3">
          {isOwner && (
            <div className="space-y-2 rounded-xl border border-edge bg-abyss/40 p-3">
              <p className="font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Criar convite</p>
              <input
                className={`${inputCls} w-full font-mono uppercase`}
                placeholder="código personalizado (opcional)"
                value={customCode}
                onChange={(e) => { setCustomCode(e.target.value.toUpperCase()); setInviteMsg(null); }}
                maxLength={24}
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block font-body text-[10px] text-ink-dim uppercase tracking-widest">Máx. usos</span>
                  <input
                    className={inputCls}
                    type="number"
                    min={0}
                    placeholder="Ilimitado"
                    value={inviteMaxUses}
                    onChange={(e) => setInviteMaxUses(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-body text-[10px] text-ink-dim uppercase tracking-widest">Expira em</span>
                  <select className={inputCls} value={inviteExpireHours} onChange={(e) => setInviteExpireHours(e.target.value)}>
                    <option value="0">Nunca</option>
                    <option value="1">1 hora</option>
                    <option value="24">24 horas</option>
                    <option value="168">7 dias</option>
                    <option value="720">30 dias</option>
                  </select>
                </label>
              </div>
              <button
                onClick={() => {
                  const code = customCode.trim() || Math.random().toString(36).slice(2, 8).toUpperCase();
                  const maxUses = inviteMaxUses ? Math.max(0, Number(inviteMaxUses)) : null;
                  const hours = Number(inviteExpireHours || 0);
                  const expiresAt = hours > 0 ? Date.now() + hours * 3600_000 : null;
                  const c = createInvite(server.id, code, { maxUses: maxUses || null, expiresAt });
                  if (/^[A-Z0-9-]{3,24}$/.test(c)) {
                    copy(inviteUrl(c));
                    setCustomCode("");
                    setInviteMaxUses("");
                    setInviteExpireHours("0");
                    setInviteMsg(null);
                  } else {
                    setInviteMsg(c);
                  }
                }}
                className="btn-neon w-full rounded-xl px-4 py-2.5 font-display text-[10px] font-bold tracking-widest uppercase"
              >
                {customCode.trim() ? "Criar código" : "Gerar convite"}
              </button>
              {inviteMsg && <p className="font-body text-xs text-neon-red">{inviteMsg}</p>}
            </div>
          )}
          {server.invites.length === 0 && (
            <p className="py-4 text-center font-body text-xs text-ink-dim/60">nenhum convite ativo</p>
          )}
          {server.invites.map((inv) => {
            const expired = !!inv.expiresAt && inv.expiresAt < Date.now();
            return (
              <div key={inv.code} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${expired ? "border-neon-red/30 bg-neon-red/5" : "border-edge bg-abyss/40"}`}>
                <div className="min-w-0">
                  <span className="block truncate font-mono text-sm font-bold tracking-wider text-neon-cyan">
                    clutch.gg/invite/{inv.code}
                  </span>
                  <span className="font-body text-[11px] text-ink-dim">
                    {inv.uses} usos {inv.maxUses ? `/ ${inv.maxUses}` : "• ilimitado"}
                    {inv.expiresAt ? ` • ${expired ? "expirado" : `expira em ${new Date(inv.expiresAt).toLocaleString("pt-BR")}`}` : " • sem expiração"}
                  </span>
                </div>
                <div className="ml-auto flex shrink-0 gap-1.5">
                  <button
                    onClick={() => copy(inviteUrl(inv.code))}
                    className="btn-ghost rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
                  >
                    {copied === inviteUrl(inv.code) ? "copiado!" : "copiar"}
                  </button>
                  {isOwner && (
                    <button
                      onClick={() => revokeInvite(server.id, inv.code)}
                      className="rounded-lg border border-neon-red/40 px-2.5 py-1 font-display text-[9px] font-bold tracking-widest text-neon-red uppercase hover:bg-neon-red/10"
                    >
                      revogar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "membros" && (
        <div className="space-y-1.5">
          <p className="mb-2 font-body text-[11px] text-ink-dim">
            {memberList.filter((u) => u.status !== "offline").length} online de {memberList.length} membros
          </p>
          {memberList.map((u) => {
            const memberIsOwner = u.id === server.ownerId;
            const isSelf = u.id === sessionId;
            return (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/40 px-3 py-2">
                <span
                  className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold"
                  style={{ background: `${u.color}22`, color: u.color }}
                >
                  {u.displayName.slice(0, 2).toUpperCase()}
                  <span
                    className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-panel ${
                      u.status === "online" ? "bg-neon-lime" : u.status === "idle" ? "bg-neon-amber" : u.status === "dnd" ? "bg-neon-red" : "bg-ink-dim/50"
                    }`}
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-sm font-semibold" style={{ color: u.color }}>
                    {u.displayName}
                    {memberIsOwner && <span className="ml-1.5 font-body text-[9px] font-bold tracking-widest text-neon-amber uppercase">dono</span>}
                  </p>
                  <p className="truncate font-body text-[10px] text-ink-dim/70">@{u.username}</p>
                  {server.roles.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {server.roles.map((r) => {
                        const has = (server.memberRoles[u.id] ?? []).includes(r.id);
                        const canToggle = isOwner && !memberIsOwner && !isSelf;
                        return (
                          <button
                            key={r.id}
                            disabled={!canToggle}
                            onClick={() => canToggle && toggleMemberRole(server.id, u.id, r.id)}
                            className={`rounded-full border px-1.5 py-0.5 font-body text-[9px] font-bold tracking-wider uppercase transition-all ${
                              has ? "border-transparent text-white" : "border-edge text-ink-dim/50 hover:text-ink-dim"
                            } ${!canToggle ? "cursor-default" : "cursor-pointer hover:border-neon-cyan/40"}`}
                            style={has ? { background: r.color } : undefined}
                            title={canToggle ? "clique para alternar" : r.name}
                          >
                            {r.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                {isOwner && !isSelf && !memberIsOwner && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => kickMember(server.id, u.id)}
                      className="rounded-lg border border-neon-amber/40 px-2 py-1 font-display text-[9px] font-bold tracking-widest text-neon-amber uppercase hover:bg-neon-amber/10"
                    >
                      kick
                    </button>
                    <button
                      onClick={() => banMember(server.id, u.id)}
                      className="rounded-lg border border-neon-red/40 px-2 py-1 font-display text-[9px] font-bold tracking-widest text-neon-red uppercase hover:bg-neon-red/10"
                    >
                      ban
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {server.bannedIds.length > 0 && (
            <div className="mt-4">
              <p className={labelCls}>Banidos ({server.bannedIds.length})</p>
              {server.bannedIds.map((bid) => {
                const u = users.find((x) => x.id === bid);
                return (
                  <div key={bid} className="mb-1 flex items-center justify-between rounded-lg border border-edge bg-abyss/40 px-3 py-2">
                    <span className="font-body text-sm text-ink-dim">{u?.displayName ?? bid}</span>
                    <button
                      onClick={() => unbanMember(server.id, bid)}
                      className="btn-ghost rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
                    >
                      desbanir
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "cargos" && <RolesEditor server={server} />}

      {tab === "moderacao" && (
        <ModerationPanel server={server} canManage={isOwner || server.roles.some((r) => (server.memberRoles[sessionId ?? ""] ?? []).includes(r.id) && r.permissions.includes("manageServer"))} />
      )}

      {tab === "audit" && (
        <div className="space-y-1.5">
          {server.audit.length === 0 && (
            <p className="py-4 text-center font-body text-xs text-ink-dim/60">nenhum registro ainda</p>
          )}
          {server.audit.slice(0, 50).map((a) => {
            const actor = users.find((u) => u.id === a.actorId);
            return (
              <div key={a.id} className="flex items-baseline gap-2 rounded-lg px-2 py-1.5 hover:bg-panel-2/60">
                <span className="shrink-0 font-body text-[10px] text-ink-dim/60">
                  {new Date(a.ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className="font-body text-xs">
                  <span style={{ color: actor?.color }}>{actor?.displayName ?? "?"}</span>{" "}
                  <span className="text-ink-dim">{a.detail}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {tab === "perigo" && (
        <div className="space-y-4">
          {!isOwner && (
            <div className="rounded-xl border border-neon-amber/40 bg-neon-amber/5 p-4">
              <p className="font-display text-xs font-bold tracking-widest text-neon-amber uppercase">Sair do servidor</p>
              <p className="mt-1 font-body text-xs text-ink-dim">Você deixará de ver canais e mensagens deste servidor.</p>
              <button
                onClick={() => { leaveServer(server.id); onClose(); }}
                className="mt-3 w-full rounded-xl border border-neon-amber/60 py-2.5 font-display text-xs font-bold tracking-widest text-neon-amber uppercase transition-colors hover:bg-neon-amber/20"
              >
                Sair do servidor
              </button>
            </div>
          )}

          {isOwner && (
            <>
              <div className="rounded-xl border border-neon-amber/40 bg-neon-amber/5 p-4 space-y-2">
                <p className="font-display text-xs font-bold tracking-widest text-neon-amber uppercase">Transferir propriedade</p>
                <p className="font-body text-xs text-ink-dim">Transfira o servidor para outro membro. Essa ação exige cuidado.</p>
                <select className={inputCls} value={transferTo} onChange={(e) => { setTransferTo(e.target.value); setTransferMsg(null); }}>
                  <option value="">Selecione um membro…</option>
                  {memberList.filter((u) => u.id !== server.ownerId).map((u) => (
                    <option key={u.id} value={u.id}>{u.displayName} (@{u.username})</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    if (!transferTo) { setTransferMsg("Selecione um membro."); return; }
                    const err = transferOwnership(server.id, transferTo);
                    setTransferMsg(err ?? "Propriedade transferida.");
                    if (!err) setTransferTo("");
                  }}
                  className="btn-ghost w-full rounded-xl py-2.5 font-display text-[10px] font-bold tracking-widest uppercase"
                >
                  Confirmar transferência
                </button>
                {transferMsg && <p className={`font-body text-xs ${transferMsg.includes("transferida") ? "text-neon-lime" : "text-neon-red"}`}>{transferMsg}</p>}
              </div>

              <div className="rounded-xl border border-neon-red/40 bg-neon-red/5 p-4">
                <p className="font-display text-xs font-bold tracking-widest text-neon-red uppercase">Excluir servidor</p>
                <p className="mt-1 font-body text-xs text-ink-dim">
                  Excluir o servidor remove todos os canais, mensagens e convites permanentemente.
                </p>
                {!confirmDeleteServer ? (
                  <button
                    onClick={() => setConfirmDeleteServer(true)}
                    className="mt-3 w-full rounded-xl border border-neon-red/60 py-2.5 font-display text-xs font-bold tracking-widest text-neon-red uppercase transition-colors hover:bg-neon-red/20"
                  >
                    Excluir servidor
                  </button>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => { deleteServer(server.id); onClose(); }}
                      className="flex-1 rounded-xl bg-neon-red/80 py-2.5 font-display text-[10px] font-bold tracking-widest text-white uppercase"
                    >
                      Confirmar exclusão
                    </button>
                    <button
                      onClick={() => setConfirmDeleteServer(false)}
                      className="flex-1 rounded-xl border border-edge py-2.5 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- settings do usuário ---------------- */

function DeveloperTab() {
  const [lang, setLang] = useState<"pt" | "en" | "es">("pt");
  const [bots, setBots] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    import("@/lib/api").then(({ api }) => api.listBots().then((r) => setBots(r.bots ?? [])).catch(() => {}));
  }, []);

  const create = async () => {
    if (!name.trim()) return;
    try {
      const { api } = await import("@/lib/api");
      const r = await api.createBot(name.trim());
      setToken(r.token);
      setBots((b) => [...b, r.bot]);
      setName("");
      setMsg("Bot criado! Guarde o token — ele não aparece de novo.");
    } catch (e: any) {
      setMsg(e?.message ?? "falha ao criar bot");
    }
  };

  const TUT: Record<string, { title: string; steps: string[] }> = {
    pt: {
      title: "Tutorial — criar e conectar um bot",
      steps: [
        "1. Crie o bot acima e copie o token (aparece uma única vez).",
        "2. Conecte via WebSocket em wss://SEU_DOMINIO/ws com o header Authorization: Bearer <token>.",
        "3. Envie JSON: {\"t\":\"auth\",\"token\":\"<token>\"} para autenticar.",
        "4. Para mandar mensagem: {\"t\":\"action\",\"name\":\"sendMessage\",\"args\":[\"<channelId>\",\"olá!\"]}.",
        "5. Permissões: o bot só age em canais/servidores onde foi adicionado; respeita cargos e permissões.",
        "6. Docs completos: /api/bots (GET lista, POST cria), /api/bots/:id/token (regenera), /api/bots/:id/servers (adiciona/remove).",
      ],
    },
    en: {
      title: "Tutorial — create and connect a bot",
      steps: [
        "1. Create the bot above and copy the token (shown only once).",
        "2. Connect via WebSocket to wss://YOUR_DOMAIN/ws with header Authorization: Bearer <token>.",
        "3. Send JSON: {\"t\":\"auth\",\"token\":\"<token>\"} to authenticate.",
        "4. To send a message: {\"t\":\"action\",\"name\":\"sendMessage\",\"args\":[\"<channelId>\",\"hello!\"]}.",
        "5. Permissions: the bot only acts in channels/servers it was added to; roles and permissions are enforced.",
        "6. Full docs: /api/bots (GET list, POST create), /api/bots/:id/token (regenerate), /api/bots/:id/servers (add/remove).",
      ],
    },
    es: {
      title: "Tutorial — crear y conectar un bot",
      steps: [
        "1. Crea el bot arriba y copia el token (se muestra una sola vez).",
        "2. Conéctate por WebSocket a wss://TU_DOMINIO/ws con el header Authorization: Bearer <token>.",
        "3. Envía JSON: {\"t\":\"auth\",\"token\":\"<token>\"} para autenticar.",
        "4. Para enviar un mensaje: {\"t\":\"action\",\"name\":\"sendMessage\",\"args\":[\"<channelId>\",\"¡hola!\"]}.",
        "5. Permisos: el bot solo actúa en canales/servidores donde fue añadido; respeta cargos y permisos.",
        "6. Docs completos: /api/bots (GET lista, POST crea), /api/bots/:id/token (regenera), /api/bots/:id/servers (añade/quita).",
      ],
    },
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-neon-cyan/30 bg-neon-cyan/5 p-3">
        <p className="mb-2 font-display text-[11px] font-bold tracking-widest text-neon-cyan uppercase">Criar bot</p>
        <div className="flex gap-2">
          <input className={inputCls} placeholder="nome do bot" value={name} onChange={(e) => setName(e.target.value)} />
          <button onClick={create} className="btn-neon shrink-0 rounded-lg px-4 font-display text-[10px] font-bold tracking-widest uppercase">Criar</button>
        </div>
        {token && (
          <p className="mt-2 break-all rounded-lg border border-neon-amber/40 bg-neon-amber/10 px-2 py-1.5 font-mono text-[10px] text-neon-amber">
            token: {token}
          </p>
        )}
        {msg && <p className="mt-2 font-body text-[11px] text-ink-dim">{msg}</p>}
        {bots.length > 0 && (
          <ul className="mt-2 space-y-1">
            {bots.map((b) => (
              <li key={b.id} className="flex items-center justify-between rounded-lg border border-edge bg-abyss/40 px-2 py-1 font-body text-[11px] text-ink-dim">
                <span>{b.displayName ?? b.username}</span>
                <span className="font-mono text-[9px] text-ink-dim/60">{b.id}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded-xl border border-edge bg-abyss/40 p-3">
        <div className="mb-2 flex items-center gap-1">
          {(["pt", "en", "es"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`rounded-md px-2 py-1 font-display text-[9px] font-bold tracking-widest uppercase ${lang === l ? "bg-neon-cyan/15 text-neon-cyan" : "text-ink-dim hover:text-ink"}`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="mb-1.5 font-display text-[11px] font-bold tracking-wider text-ink uppercase">{TUT[lang].title}</p>
        <ol className="space-y-1">
          {TUT[lang].steps.map((s, i) => (
            <li key={i} className="font-body text-[11px] leading-relaxed text-ink-dim">{s}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function UserSettingsModal({ onClose }: { onClose: () => void }) {
  const sessionId = useStore((s) => s.sessionId);
  const me = useStore((s) => s.users.find((u) => u.id === sessionId));
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const updateProfile = useStore((s) => s.updateProfile);
  const changePassword = useStore((s) => s.changePassword);
  const deleteAccount = useStore((s) => s.deleteAccount);
  const blockedIds = useStore((s) => s.blockedIds);
  const unblockUser = useStore((s) => s.unblockUser);
  const users = useStore((s) => s.users);

  const [tab, setTab] = useState<"conta" | "privacidade" | "aparencia" | "audio" | "notificacoes" | "developer">("conta");
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [twofaInput, setTwofaInput] = useState("");
  const [twofaMsg, setTwofaMsg] = useState<string | null>(null);
  const enableTwofa = useStore((s) => s.enableTwofa);
  const disableTwofa = useStore((s) => s.disableTwofa);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [theme, setTheme] = useState(getTheme());
  const [density, setDensity] = useState(getDensity());

  const tabs = [
    { id: "conta", label: "Conta" },
    { id: "privacidade", label: "Privacidade" },
    { id: "aparencia", label: "Aparência" },
    { id: "audio", label: "Áudio" },
    { id: "notificacoes", label: "Notificações" },
    { id: "developer", label: "Developer" },
  ] as const;

  if (!me) return null;

  const toggle = (key: keyof typeof settings) => updateSettings({ [key]: !settings[key] });

  return (
    <Modal title="Configurações do usuário" onClose={onClose} wide>
      <div className="flex gap-5 max-sm:flex-col">
        <nav className="flex w-32 shrink-0 flex-col gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-2 text-left font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                tab === t.id ? "btn-neon" : "text-ink-dim hover:bg-edge/40 hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 flex-1">
      {tab === "developer" && <DeveloperTab />}
      {tab === "conta" && (
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/40 p-3">
            <div className="font-body text-sm text-ink-dim">
              Logado como <span className="font-semibold" style={{ color: me.color }}>{me.displayName}</span>
              <br />{publicId(me)} • @{me.username} • {me.email}
            </div>
          </div>
          <div>
            <label className={labelCls}>Alterar senha</label>
            <div className="space-y-2">
              <input type="password" className={inputCls} placeholder="senha atual" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
              <input type="password" className={inputCls} placeholder="nova senha" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              <button
                onClick={() => {
                  const err = changePassword(oldPw, newPw);
                  setPwMsg(err ?? "Senha alterada com sucesso!");
                  if (!err) { setOldPw(""); setNewPw(""); }
                }}
                className="btn-ghost w-full rounded-xl py-2 font-display text-[10px] font-bold tracking-widest uppercase"
              >
                Trocar senha
              </button>
              {pwMsg && <p className={`font-body text-xs ${pwMsg.includes("sucesso") ? "text-neon-lime" : "text-neon-red"}`}>{pwMsg}</p>}
            </div>
          </div>
          <div className="rounded-xl border border-edge bg-abyss/40 p-3">
            <label className={labelCls}>Autenticação em 2 fatores (2FA)</label>
            {me.twofaEnabled ? (
              <div className="space-y-2">
                <p className="font-body text-xs text-neon-lime">2FA ativo nesta conta.</p>
                <button
                  onClick={() => { disableTwofa(); setTwofaMsg("2FA desativado"); }}
                  className="btn-ghost w-full rounded-xl py-2 font-display text-[10px] font-bold tracking-widest uppercase"
                >
                  Desativar 2FA
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-body text-[11px] text-ink-dim">Escolha um código (mín. 4 caracteres). Ele será pedido no login.</p>
                <input
                  className={inputCls}
                  placeholder="seu código 2FA"
                  value={twofaInput}
                  onChange={(e) => setTwofaInput(e.target.value.toUpperCase())}
                  maxLength={10}
                />
                <button
                  onClick={() => {
                    const err = enableTwofa(twofaInput);
                    setTwofaMsg(err ?? "2FA ativado com sucesso!");
                    if (!err) setTwofaInput("");
                  }}
                  className="btn-neon w-full rounded-xl py-2 font-display text-[10px] font-bold tracking-widest uppercase"
                >
                  Ativar 2FA
                </button>
              </div>
            )}
            {twofaMsg && <p className="mt-1 font-body text-xs text-neon-cyan">{twofaMsg}</p>}
          </div>
          <div className="rounded-xl border border-neon-red/40 bg-neon-red/5 p-4">
            <p className="font-display text-xs font-bold tracking-widest text-neon-red uppercase">Excluir conta</p>
            {!confirmDelete ? (
              <button onClick={() => setConfirmDelete(true)} className="mt-2 font-body text-xs text-ink-dim underline hover:text-neon-red">
                quero excluir minha conta permanentemente
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <button onClick={() => { deleteAccount(); onClose(); }} className="flex-1 rounded-lg bg-neon-red/80 py-2 font-display text-[10px] font-bold tracking-widest text-white uppercase">
                  Confirmar exclusão
                </button>
                <button onClick={() => setConfirmDelete(false)} className="flex-1 rounded-lg border border-edge py-2 font-body text-xs text-ink-dim">
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "privacidade" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-edge bg-abyss/40 p-4 space-y-3">
            <p className="font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Quem pode interagir com você</p>
            <label className="block">
              <span className="mb-1 block font-body text-xs text-ink-dim">Solicitações de amizade</span>
              <select
                className="neon-input w-full rounded-lg px-3 py-2 font-body text-sm text-ink"
                value={me.privacyFriendRequests ?? "everyone"}
                onChange={(e) => updateProfile({ privacyFriendRequests: e.target.value as "everyone" | "none" })}
              >
                <option value="everyone">Todos</option>
                <option value="none">Ninguém (desativar pedidos)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block font-body text-xs text-ink-dim">Mensagens diretas (novas conversas)</span>
              <select
                className="neon-input w-full rounded-lg px-3 py-2 font-body text-sm text-ink"
                value={me.privacyDms ?? "everyone"}
                onChange={(e) => updateProfile({ privacyDms: e.target.value as "everyone" | "friends" | "none" })}
              >
                <option value="everyone">Todos</option>
                <option value="friends">Somente amigos</option>
                <option value="none">Ninguém</option>
              </select>
            </label>
            <button
              onClick={() => updateProfile({ privacyShowActivity: !(me.privacyShowActivity ?? true) })}
              className="flex w-full items-center justify-between rounded-xl border border-edge bg-abyss/40 px-4 py-3 text-left transition-all hover:border-neon-cyan/30"
            >
              <div>
                <p className="font-body text-sm font-semibold text-ink">Mostrar atividade/status</p>
                <p className="font-body text-[11px] text-ink-dim">Permitir que outros vejam seu status e atividade</p>
              </div>
              <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${(me.privacyShowActivity ?? true) ? "bg-[var(--color-toggle)]" : "bg-edge"}`}>
                <span className={`block h-4 w-4 rounded-full bg-void transition-transform ${(me.privacyShowActivity ?? true) ? "translate-x-4" : ""}`} />
              </span>
            </button>
            <p className="font-body text-[10px] text-ink-dim/60">Bloqueios sempre têm prioridade sobre estas configurações.</p>
          </div>

          <div className="rounded-xl border border-edge bg-abyss/40 p-4 space-y-2">
            <p className="font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Usuários bloqueados</p>
            {(() => {
              const myBlocked = blockedIds[sessionId ?? ""] ?? [];
              return (
                <>
                  {myBlocked.length === 0 && <p className="py-2 font-body text-xs text-ink-dim/60">nenhum usuário bloqueado</p>}
                  {myBlocked.map((bid) => {
                    const u = users.find((x) => x.id === bid);
                    return (
                      <div key={bid} className="flex items-center justify-between rounded-lg border border-edge bg-abyss/40 px-3 py-2">
                        <span className="font-body text-sm text-ink-dim">{u?.displayName ?? bid}</span>
                        <button onClick={() => unblockUser(bid)} className="btn-ghost rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase">
                          desbloquear
                        </button>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {tab === "aparencia" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-edge bg-abyss/40 p-4">
            <p className="mb-2 font-body text-sm font-semibold text-ink">Tema</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allThemes().map((t) => {
                const tier = activeVipTier(me)?.id ?? null;
                const locked = !canUseTheme(t.id, tier);
                const p = t.palette;
                return (
                <button
                  key={t.id}
                  disabled={locked}
                  title={locked ? `🔒 Exclusivo VIP ${t.minTier}+` : t.desc}
                  onClick={() => { if (!locked) { applyTheme(t.id); setTheme(t.id); } }}
                  className={`group relative overflow-hidden rounded-xl border p-2 text-left transition-all ${
                    locked ? "cursor-not-allowed border-neon-amber/40 opacity-70" : theme === t.id ? "border-neon-cyan ring-1 ring-neon-cyan/40" : "border-edge hover:border-neon-cyan/40"
                  }`}
                >
                  {/* preview do tema */}
                  <span className="mb-2 flex h-14 w-full overflow-hidden rounded-lg" style={{ background: p.bg }}>
                    <span className="flex w-1/4 flex-col gap-1 p-1" style={{ background: p.abyss }}>
                      <span className="h-1.5 w-full rounded" style={{ background: p.cyan }} />
                      <span className="h-1.5 w-3/4 rounded" style={{ background: p.edge }} />
                      <span className="h-1.5 w-2/3 rounded" style={{ background: p.edge }} />
                    </span>
                    <span className="flex flex-1 flex-col gap-1 p-1.5" style={{ background: p.panel }}>
                      <span className="h-1.5 w-1/2 rounded" style={{ background: p.pink }} />
                      <span className="h-1.5 w-4/5 rounded" style={{ background: p.inkDim }} />
                      <span className="h-1.5 w-3/5 rounded" style={{ background: p.inkDim }} />
                      <span className="mt-auto h-2 w-1/3 rounded" style={{ background: p.purple }} />
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    {locked && <span className="text-neon-amber">🔒</span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-body text-xs font-semibold text-ink">{t.label}</span>
                      <span className="block truncate font-body text-[10px] text-ink-dim">{t.desc}</span>
                    </span>
                    {theme === t.id && <span className="font-display text-[9px] font-bold text-neon-cyan uppercase">ativo</span>}
                  </span>
                </button>
              ); })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const base = themeById(theme)?.palette ?? THEMES[0].palette;
                  const id = `custom-${Date.now().toString(36)}`;
                  const t = { id, label: "Tema personalizado", desc: "Criado por você", palette: { ...base }, custom: true };
                  saveCustomThemes([...getCustomThemes(), t]);
                  applyTheme(id);
                  setTheme(id);
                }}
                className="btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase"
              >
                + Duplicar tema atual
              </button>
              <button
                onClick={() => {
                  const data = JSON.stringify(getCustomThemes(), null, 2);
                  const blob = new Blob([data], { type: "application/json" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = "clutch-temas.json";
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
                className="btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase"
              >
                Exportar temas
              </button>
              <label className="btn-ghost cursor-pointer rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase">
                Importar temas
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      try {
                        const arr = JSON.parse(String(r.result));
                        if (Array.isArray(arr)) {
                          const clean = arr.map(sanitizeTheme).filter(Boolean) as any[];
                          if (clean.length) saveCustomThemes([...getCustomThemes(), ...clean]);
                        }
                      } catch {}
                    };
                    r.readAsText(f);
                  }}
                />
              </label>
            </div>
          </div>
          <div className="rounded-xl border border-edge bg-abyss/40 p-4 space-y-3">
            <p className="font-body text-sm font-semibold text-ink">Fundo &amp; Toggles (tema)</p>
            <div className="flex flex-wrap gap-2">
              <label className="btn-ghost cursor-pointer rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase">
                Foto de fundo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const r = new FileReader();
                  r.onload = () => {
                    const base = themeById(theme) ?? THEMES[0];
                    const id = base.custom ? base.id : `custom-${Date.now().toString(36)}`;
                    const t = { ...base, id, label: base.custom ? base.label : "Tema personalizado", desc: "Personalizado", custom: true, palette: { ...base.palette, bgImage: String(r.result) } };
                    saveCustomThemes([...getCustomThemes().filter((x) => x.id !== id), t]); applyTheme(id); setTheme(id);
                  }; r.readAsDataURL(f);
                }} />
              </label>
              <button onClick={() => { const base = themeById(theme) ?? THEMES[0]; const id = base.custom ? base.id : `custom-${Date.now().toString(36)}`; const t = { ...base, id, label: base.custom ? base.label : "Tema personalizado", desc: "Personalizado", custom: true, palette: { ...base.palette, bgImage: undefined } }; saveCustomThemes([...getCustomThemes().filter((x) => x.id !== id), t]); applyTheme(id); setTheme(id); }} className="btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase">Remover foto</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="rounded-lg border border-edge bg-abyss/60 px-3 py-2">
                <span className="mb-1 block font-body text-[11px] text-ink-dim">Cor das toggles</span>
                <input type="color" value={(themeById(theme)?.palette.toggle) || (themeById(theme)?.palette.cyan) || "#e8e8e8"} onChange={(e) => { const base = themeById(theme) ?? THEMES[0]; const id = base.custom ? base.id : `custom-${Date.now().toString(36)}`; const t = { ...base, id, label: base.custom ? base.label : "Tema personalizado", desc: "Personalizado", custom: true, palette: { ...base.palette, toggle: e.target.value } }; saveCustomThemes([...getCustomThemes().filter((x) => x.id !== id), t]); applyTheme(id); setTheme(id); }} className="h-9 w-14 cursor-pointer rounded border-0 bg-transparent" />
              </label>
              <label className="rounded-lg border border-edge bg-abyss/60 px-3 py-2">
                <span className="mb-1 block font-body text-[11px] text-ink-dim">Blur do fundo (px)</span>
                <input type="range" min={0} max={24} step={1} value={themeById(theme)?.palette.glassBlur ?? 8} onChange={(e) => { const v = Number(e.target.value); const base = themeById(theme) ?? THEMES[0]; const id = base.custom ? base.id : `custom-${Date.now().toString(36)}`; const t = { ...base, id, label: base.custom ? base.label : "Tema personalizado", desc: "Personalizado", custom: true, palette: { ...base.palette, glassBlur: v } }; saveCustomThemes([...getCustomThemes().filter((x) => x.id !== id), t]); applyTheme(id); setTheme(id); }} className="w-full accent-neon-cyan" />
              </label>
              <label className="rounded-lg border border-edge bg-abyss/60 px-3 py-2">
                <span className="mb-1 block font-body text-[11px] text-ink-dim">Transparência dos painéis</span>
                <input type="range" min={0.15} max={1} step={0.05} value={themeById(theme)?.palette.glassAlpha ?? 1} onChange={(e) => { const v = Number(e.target.value); const base = themeById(theme) ?? THEMES[0]; const id = base.custom ? base.id : `custom-${Date.now().toString(36)}`; const t = { ...base, id, label: base.custom ? base.label : "Tema personalizado", desc: "Personalizado", custom: true, palette: { ...base.palette, glassAlpha: v } }; saveCustomThemes([...getCustomThemes().filter((x) => x.id !== id), t]); applyTheme(id); setTheme(id); }} className="w-full accent-neon-cyan" />
              </label>
              <label className="rounded-lg border border-edge bg-abyss/60 px-3 py-2">
                <span className="mb-1 block font-body text-[11px] text-ink-dim">Fundo das mensagens</span>
                <input type="range" min={0} max={1} step={0.05} value={themeById(theme)?.palette.msgAlpha ?? 0} onChange={(e) => { const v = Number(e.target.value); const base = themeById(theme) ?? THEMES[0]; const id = base.custom ? base.id : `custom-${Date.now().toString(36)}`; const t = { ...base, id, label: base.custom ? base.label : "Tema personalizado", desc: "Personalizado", custom: true, palette: { ...base.palette, msgAlpha: v } }; saveCustomThemes([...getCustomThemes().filter((x) => x.id !== id), t]); applyTheme(id); setTheme(id); }} className="w-full accent-neon-cyan" />
              </label>
            </div>
            <p className="font-body text-[10px] text-ink-dim">Foto de fundo + transparência = tema vidro. Ao editar tema padrão, vira “Tema personalizado”.</p>
          </div>

          <div className="rounded-xl border border-edge bg-abyss/40 p-4">
            <p className="mb-2 font-body text-sm font-semibold text-ink">Densidade da interface</p>
            <div className="grid grid-cols-3 gap-2">
              {(["compact", "comfortable", "expanded"] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => { applyDensity(d); setDensity(d); }}
                  className={`rounded-lg border px-2 py-2 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                    density === d ? "border-neon-cyan bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim hover:border-neon-cyan/40 hover:text-ink"
                  }`}
                >
                  {d === "compact" ? "Compacto" : d === "comfortable" ? "Confortável" : "Expandido"}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-edge bg-abyss/40 p-4">
            <p className="mb-2 font-body text-sm font-semibold text-ink">Layout da interface</p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-neon-cyan/30 bg-neon-cyan/10 px-3 py-2">
              <span className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">PC (desktop)</span>
              <span className="font-body text-[11px] text-ink-dim">Layout único ativo</span>
            </div>
          </div>
          {(
            [
              { key: "compact", label: "Modo compacto", desc: "mensagens mais juntas" },
              { key: "notifications", label: "Notificações", desc: "avisos de novas mensagens" },
              { key: "sounds", label: "Sons", desc: "efeitos sonoros de notificação" },
              { key: "spellcheck", label: "Corretor ortográfico", desc: "verificação do navegador" },
            ] as const
          ).map((o) => (
            <button
              key={o.key}
              onClick={() => toggle(o.key)}
              className="flex w-full items-center justify-between rounded-xl border border-edge bg-abyss/40 px-4 py-3 text-left transition-all hover:border-neon-cyan/30"
            >
              <div>
                <p className="font-body text-sm font-semibold text-ink">{o.label}</p>
                <p className="font-body text-[11px] text-ink-dim">{o.desc}</p>
              </div>
              <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${settings[o.key] ? "bg-[var(--color-toggle)]" : "bg-edge"}`}>
                <span className={`block h-4 w-4 rounded-full bg-void transition-transform ${settings[o.key] ? "translate-x-4" : ""}`} />
              </span>
            </button>
          ))}
        </div>
      )}

      {tab === "audio" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-edge bg-abyss/40 p-4">
            <p className="mb-2 font-body text-sm font-semibold text-ink">Som da chamada</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                { id: "default", label: "Padrão" },
                { id: "neon", label: "Neon" },
                { id: "bell", label: "Sino" },
                { id: "retro", label: "Retrô" },
                { id: "none", label: "Silencioso" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => updateSettings({ voiceSound: s.id })}
                  className={`rounded-lg border px-2 py-2 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                    (settings.voiceSound ?? "default") === s.id
                      ? "border-neon-cyan bg-neon-cyan/15 text-neon-cyan"
                      : "border-edge text-ink-dim hover:border-neon-cyan/40 hover:text-ink"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-2 font-body text-[10px] text-ink-dim/60">Som tocado quando alguém entra ou sai da chamada.</p>
          </div>
          <div className="rounded-xl border border-edge bg-abyss/40 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="font-body text-sm font-semibold text-ink">Sensibilidade do microfone</label>
              <span className="font-mono text-xs text-neon-cyan">{Math.round(settings.micSensitivity * 100)}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={200}
              step={5}
              value={Math.round(settings.micSensitivity * 100)}
              onChange={(e) => updateSettings({ micSensitivity: Number(e.target.value) / 100 })}
              className="w-full accent-neon-cyan"
            />
            <p className="mt-1 font-body text-[10px] text-ink-dim/60">
              ajusta o ganho do seu mic em chamadas de voz — aplica na hora
            </p>
          </div>
          {(
            [
              { key: "noiseSuppression", label: "Supressor de ruído", desc: "remove chiado, teclado e ventilador do seu áudio" },
              { key: "echoCancellation", label: "Cancelamento de eco", desc: "evita que os outros te ouçam em delay" },
              { key: "autoGainControl", label: "Ganho automático", desc: "normaliza o volume do microfone sozinho" },
            ] as const
          ).map((o) => (
            <button
              key={o.key}
              onClick={() => toggle(o.key)}
              className="flex w-full items-center justify-between rounded-xl border border-edge bg-abyss/40 px-4 py-3 text-left transition-all hover:border-neon-cyan/30"
            >
              <div>
                <p className="font-body text-sm font-semibold text-ink">{o.label}</p>
                <p className="font-body text-[11px] text-ink-dim">{o.desc}</p>
              </div>
              <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${settings[o.key] ? "bg-[var(--color-toggle)]" : "bg-edge"}`}>
                <span className={`block h-4 w-4 rounded-full bg-void transition-transform ${settings[o.key] ? "translate-x-4" : ""}`} />
              </span>
            </button>
          ))}
          <p className="font-body text-[10px] text-ink-dim/60">
            * as opções de processamento valem pro próximo canal de voz que você entrar
          </p>
        </div>
      )}

      {tab === "notificacoes" && (
        <div className="space-y-3">
          <p className="font-body text-xs text-ink-dim">
            Gerencie notificações por canal usando o botão <span className="text-neon-amber">"silenciar canal"</span> na parte inferior do chat.
          </p>
          <div className="rounded-xl border border-edge bg-abyss/40 p-3 font-body text-xs text-ink-dim">
            Canais silenciados mostram <VolumeX size={11} className="inline text-ink-dim" /> na lista. Menções ainda aparecem.
          </div>
        </div>
      )}
        </div>
      </div>

    </Modal>
  );
}

/* ---------------- emojis do servidor ---------------- */

function ServerEmojiManager({ serverId, canManage }: { serverId: string; canManage: boolean }) {
  const customEmojis = useStore((s) => s.customEmojis);
  const servers = useStore((s) => s.servers);
  const addEmoji = useStore((s) => s.addEmoji);
  const deleteEmoji = useStore((s) => s.deleteEmoji);
  const [name, setName] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = customEmojis.filter((e) => e.serverId === serverId);
  const srv = servers.find((s) => s.id === serverId);
  const lvl = levelInfo(srv?.level);
  const atCap = list.length >= lvl.emojiMax;

  const onFile = (f?: File) => {
    if (!f || f.size > 512 * 1024) return;
    const r = new FileReader();
    r.onload = () => setFile(String(r.result));
    r.readAsDataURL(f);
  };

  return (
    <div className="space-y-2">
      <p className="font-body text-[10px] text-ink-dim">
        disponíveis como <code className="text-neon-cyan">&lt;:nome:id&gt;</code> ou <code className="text-neon-cyan">:nome:</code>
        {" — "}
        <span className={atCap ? "text-neon-red" : "text-neon-cyan"}>
          {list.length}/{lvl.emojiMax} emojis (nível {lvl.level} {lvl.label})
        </span>
      </p>
      {err && <p className="font-body text-[11px] text-neon-red">{err}</p>}
      {canManage && (
        <div className="flex gap-2">
          <input
            className={`${inputCls} flex-1`}
            placeholder="nome_do_emoji"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <label className="btn-ghost flex shrink-0 cursor-pointer items-center rounded-xl px-3 font-display text-[10px] font-bold tracking-widest uppercase">
            imagem
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        </div>
      )}
      {file && canManage && (
        <div className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/40 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={file} alt="preview" className="h-10 w-10 object-contain" />
          <button
            onClick={() => {
              if (!name.trim()) return;
              const e = addEmoji(name.trim(), file, serverId);
              if (e) setErr(e);
              else { setName(""); setFile(null); setErr(null); }
            }}
            disabled={atCap}
            className="btn-neon flex-1 rounded-lg py-2 font-display text-[10px] font-bold tracking-widest uppercase disabled:opacity-40"
          >
            Adicionar emoji
          </button>
        </div>
      )}
      <div className="grid grid-cols-6 gap-2">
        {list.length === 0 && (
          <p className="col-span-6 py-3 text-center font-body text-[11px] text-ink-dim/60">nenhum emoji do servidor ainda</p>
        )}
        {list.map((e) => (
          <div key={e.id} className="group relative flex flex-col items-center rounded-lg border border-edge bg-abyss/40 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.url} alt={e.name} className="h-8 w-8 object-contain" />
            <span className="font-body text-[9px] text-ink-dim">:{e.name}:</span>
            {canManage && (
              <button
                onClick={() => deleteEmoji(e.id)}
                className="absolute -top-1 -right-1 hidden rounded-full bg-neon-red/80 px-1 font-body text-[9px] text-white group-hover:block"
              >
                x
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
