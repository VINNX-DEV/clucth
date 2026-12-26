"use client";

import { useRef, useState } from "react";
import { useStore, publicId } from "@/lib/store";
import { BANNERS } from "@/lib/banners";
import { Bot, Check, ChevronRight, Code2, Crown, Film, Gem, ImagePlus, Link2, Pencil, Rocket, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { Modal } from "./Modals";
import { activeVipTier } from "@/lib/vip";
import { computeAchievements } from "@/lib/achievements";
import { COSMETICS, NAME_COLORS, NAME_EFFECTS, NAME_FONTS, cosmeticById, cosmeticsByKind, type CosmeticItem, type CosmeticKind } from "@/lib/cosmetics";
import LockFx from "./LockFx";
import CosmeticArt from "./CosmeticArt";
import "./fonts.css";

const STATUSES = [
  { id: "online", label: "Online", color: "#3ba55d" },
  { id: "idle", label: "Ausente", color: "#f0b232" },
  { id: "dnd", label: "Ocupado", color: "#ed4245" },
  { id: "offline", label: "Invisível", color: "#80848e" },
] as const;

type Sub = null | "nameStyle" | "decoration" | "profileEffect" | "frame" | "nameplate";

function rowCls() { return "flex w-full items-center justify-between gap-4 rounded-xl border border-edge/80 bg-[#1a1a1f] px-4 py-3 text-left transition hover:border-edge hover:bg-[#202026]"; }
function labelCls() { return "mb-2 block font-body text-[12px] font-bold text-ink/90"; }
function inputCls() { return "w-full rounded-xl border border-edge bg-[#111114] px-4 py-3 font-body text-sm text-ink outline-none transition focus:border-neon-cyan/60"; }

export default function ProfileModal({ onClose, onOpenStore }: { onClose: () => void; onOpenStore?: () => void }) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const servers = useStore((s) => s.servers);
  const updateProfile = useStore((s) => s.updateProfile);
  const updateSettings = useStore((s) => s.updateSettings);
  const settings = useStore((s) => s.settings);
  const toggleServerTag = useStore((s) => s.toggleServerTag);
  const messages = useStore((s) => s.messages);
  const friends = useStore((s) => s.friends);
  const buyItem = useStore((s) => s.buyItem);
  const setServerNickname = useStore((s) => (s as any).setServerNickname);
  const me = users.find((u) => u.id === sessionId);
  const vipInfo = activeVipTier(me);
  const canFont = !!vipInfo?.animatedGifts;
  const myAchievements = me ? computeAchievements(me, { msgCount: Object.values(messages).flat().filter((m) => m.authorId === me.id).length, friendCount: (friends[me.id] ?? []).length }) : [];

  const [displayName, setDisplayName] = useState(me?.displayName ?? "");
  const [bio, setBio] = useState(me?.bio ?? "");
  const [customStatus, setCustomStatus] = useState(me?.customStatus ?? "");
  const [pronouns, setPronouns] = useState(me?.pronouns ?? "");
  const [banner, setBanner] = useState(me?.banner ?? "void");
  const [bannerUrl, setBannerUrl] = useState<string | null>(me?.bannerUrl ?? null);
  const [accent, setAccent] = useState(me?.accent ?? me?.color ?? "#7c3aed");
  const [nameColor, setNameColor] = useState<string>(me?.nameColor ?? "");
  const [status, setStatus] = useState(me?.status ?? "online");
  const [avatar, setAvatar] = useState<string | null>(me?.avatar ?? null);
  const [profileFont, setProfileFont] = useState<string | null>(me?.profileFont ?? null);
  const [nameEffect, setNameEffect] = useState<string | null>(me?.nameEffect ?? "solid");
  const [decoOverlay, setDecoOverlay] = useState<string | null>(me?.decoOverlay ?? null);
  const [frame, setFrame] = useState<string | null>(me?.frame ?? null);
  const [profileEffect, setProfileEffect] = useState<string | null>(me?.profileEffect ?? null);
  const [nameplate, setNameplate] = useState<string | null>(me?.nameplate ?? null);
  const [sub, setSub] = useState<Sub>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<"main"|"server">("main");
  const [lockedHit, setLockedHit] = useState<string | null>(null);
  const bannerRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const flashLock = (id: string) => { setLockedHit(id); window.setTimeout(() => setLockedHit((v) => (v === id ? null : v)), 1200); };

  if (!me) return null;

  const badges: { icon: typeof Crown; label: string; color: string }[] = [
    ...(me.isOwner ? [{ icon: Crown, label: "Owner", color: "#f0c75e" }] : []),
    ...(me.isDev ? [{ icon: Code2, label: "Dev", color: "#22d3ee" }] : []),
    ...(me.username === "clutchbot" ? [{ icon: Bot, label: "Bot", color: "#a78bfa" }] : []),
    ...(me.vip ? [{ icon: Gem, label: "VIP", color: "#facc15" }] : []),
    ...((me.boosts?.length ?? 0) > 0 ? [{ icon: Rocket, label: "Impulsionador", color: "#fb923c" }] : []),
  ];

  const myTags = servers.filter((s) => s.tag && s.memberIds.includes(me.id));
  const bannerIsVideo = !!bannerUrl?.startsWith("data:video");
  const previewUser = { ...me, displayName: displayName || me.username, bio, customStatus, pronouns, color: me.color, status, avatar, banner, bannerUrl, accent, profileFont, decoOverlay, frame, nameEffect, nameColor, nameplate, profileEffect } as any;

  const save = () => {
    updateProfile({ displayName: displayName.trim() || me.username, bio: bio.trim(), customStatus: customStatus.trim(), pronouns: pronouns.trim(), banner, bannerUrl, accent, nameColor, status, avatar, profileFont, nameEffect, decoOverlay, frame, profileEffect, nameplate } as any);
    onClose();
  };

  const onFile = (file: File | undefined, cb: (v: string) => void) => {
    if (!file || file.size > 6 * 1024 * 1024) return;
    const r = new FileReader();
    r.onload = () => cb(String(r.result));
    r.readAsDataURL(file);
  };

  const equip = (kind: CosmeticKind, id: string | null) => {
    if (kind === "decoration") setDecoOverlay(id);
    if (kind === "frame") setFrame(id);
    if (kind === "profileEffect") setProfileEffect(id);
    if (kind === "nameplate") setNameplate(id);
  };

  const ownOrBuy = (item: CosmeticItem) => {
    const owned = (me.decorations ?? []).includes(item.id) || item.price === 0;
    if (owned) { equip(item.kind, item.id); setMsg(null); return; }
    const err = buyItem(item.id);
    if (err) setMsg(err); else { equip(item.kind, item.id); setMsg(`"${item.name}" equipado!`); }
  };

  const nameStyle = (): React.CSSProperties => {
    const base = nameColor || accent || me.color;
    const style: React.CSSProperties = { color: base };
    if (nameEffect === "gradient") { style.backgroundImage = `linear-gradient(90deg, ${base}, #ffffff, ${base})`; style.WebkitBackgroundClip = "text"; style.color = "transparent"; }
    if (nameEffect === "neon") { style.textShadow = `0 0 10px ${base}, 0 0 24px ${base}`; }
    if (nameEffect === "pop") { style.textShadow = `2px 2px 0 #000, 0 0 12px ${base}55`; style.letterSpacing = "0.02em"; }
    if (nameEffect === "gummy") { style.textShadow = `0 2px 0 ${base}88, 0 6px 18px ${base}55`; }
    if (nameEffect === "toon") { style.WebkitTextStroke = `1px ${base}55`; style.textShadow = "2px 2px 0 #000"; }
    if (nameEffect === "prism") { style.backgroundImage = `linear-gradient(90deg, #ff5ea8, #ffd36a, #7dffb2, #7dd3ff, #c084fc)`; style.WebkitBackgroundClip = "text"; style.color = "transparent"; }
    return style;
  };

  const PreviewCard = ({ big = false }: { big?: boolean }) => (
    <div className={`rounded-2xl border border-edge bg-[#18181c] shadow-2xl ${big ? "" : ""}`}>
      <div className={`relative overflow-hidden rounded-t-2xl ${big ? "h-52" : "h-40"}`}>
        {bannerUrl ? (
          bannerIsVideo ? <video src={bannerUrl} autoPlay muted loop playsInline className="h-full w-full object-cover" /> : <img src={bannerUrl} alt="banner" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full" style={{ background: BANNERS[banner]?.css ?? BANNERS.void.css }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#18181c] via-transparent to-transparent" />
        {profileEffect && cosmeticById(profileEffect)?.image && (
          <img src={cosmeticById(profileEffect)!.image} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70 mix-blend-screen" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        )}
        <button type="button" onClick={() => bannerRef.current?.click()} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75" title="Trocar banner"><Pencil size={14} /></button>
        <input ref={bannerRef} type="file" accept="image/*,video/mp4,video/webm" className="hidden" onChange={(e) => { onFile(e.target.files?.[0], setBannerUrl); e.target.value = ""; }} />
      </div>
      <div className="px-5 pb-5">
        <div className="-mt-12 mb-3 flex items-end justify-between">
          <div className="relative">
            <div className="rounded-full border-[6px] border-[#18181c] bg-[#111114]">
              <Avatar user={previewUser} size={big ? 112 : 92} />
            </div>
            <button type="button" onClick={() => avatarRef.current?.click()} className="absolute bottom-1 right-1 z-30 grid h-8 w-8 place-items-center rounded-full bg-[#2b2d31] text-white ring-4 ring-[#18181c] hover:bg-[#3a3c42]" title="Trocar avatar"><ImagePlus size={14} /></button>
            <input ref={avatarRef} type="file" accept="image/*,video/mp4,video/webm" className="hidden" onChange={(e) => { onFile(e.target.files?.[0], setAvatar); e.target.value = ""; }} />
          </div>
          <button type="button" onClick={() => setSub("decoration")} className="mb-2 rounded-full border border-edge bg-[#2b2d31] px-4 py-2 font-body text-xs font-semibold text-ink hover:bg-[#34363c]">+ Adicionar status</button>
        </div>
        <div className="relative inline-block max-w-full rounded-xl px-1 py-1">
          {nameplate && cosmeticById(nameplate)?.image && (
            <img src={cosmeticById(nameplate)!.image} alt="" className="pointer-events-none absolute inset-0 h-full w-full rounded-xl object-cover opacity-70" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
          )}
          <div className="relative">
            <p className={`font-display text-2xl font-black tracking-wide ${profileFont ? `pf-font-${profileFont}` : ""}`} style={nameStyle()}>{displayName || me.username}</p>
            <p className="mt-0.5 font-body text-sm text-ink-dim">{me.username} • {pronouns || "sem pronomes"}</p>
          </div>
        </div>
        {badges.length > 0 && (
          <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-edge/70 bg-[#111114] px-2.5 py-2">
            {badges.map((b) => { const Icon = b.icon; return <span key={b.label} title={b.label} style={{ color: b.color }}><Icon size={18} /></span>; })}
          </div>
        )}
        {bio && <p className="mt-3 whitespace-pre-wrap font-body text-sm text-ink/85">{bio}</p>}
      </div>
    </div>
  );

  const CosmeticPicker = ({ kind, title }: { kind: CosmeticKind; title: string }) => {
    const items = cosmeticsByKind(kind);
    const selected = kind === "decoration" ? decoOverlay : kind === "frame" ? frame : kind === "profileEffect" ? profileEffect : nameplate;
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setSub(null)} className="grid h-9 w-9 place-items-center rounded-lg border border-edge bg-panel-2 text-ink-dim hover:text-ink"><X size={16} /></button>
          <div><p className="font-display text-lg font-bold text-ink">{title}</p><p className="font-body text-xs text-ink-dim">Escolha, equipe ou compre (assets PNG/VFX).</p></div>
        </div>
        <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="space-y-3">
            <PreviewCard big />
            <div className="rounded-xl border border-edge bg-[#1a1a1f] p-4">
              <p className="font-body text-sm font-semibold text-ink">{cosmeticById(selected)?.name ?? "Nenhum"}</p>
              <p className="mt-1 font-body text-xs text-ink-dim">{selected ? "Selecionado no seu perfil." : "Usando o padrão."}</p>
            </div>
          </div>
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-body text-sm font-bold text-ink">Suas opções / Loja</p>
              {onOpenStore && <button onClick={() => { onOpenStore(); onClose(); }} className="rounded-lg bg-neon-cyan/15 px-3 py-2 font-body text-xs font-bold text-neon-cyan ring-1 ring-neon-cyan/25 hover:bg-neon-cyan/20">Ir para a Loja</button>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <button onClick={() => equip(kind, null)} className={`group rounded-2xl border p-3 text-left transition ${!selected ? "border-neon-cyan/60 bg-neon-cyan/5" : "border-edge bg-[#1a1a1f] hover:border-ink-dim/40"}`}>
                <div className="mb-3 grid aspect-square place-items-center rounded-xl bg-[#111114] text-ink-dim"><X size={28} /></div>
                <p className="font-body text-sm font-semibold text-ink">Usar padrão</p>
                <p className="font-body text-[11px] text-ink-dim">Nenhum</p>
              </button>
              {items.map((item) => {
                const owned = (me.decorations ?? []).includes(item.id) || item.price === 0;
                const active = selected === item.id;
                const locked = !owned && (me.coins ?? 0) < item.price;
                return (
                  <button key={item.id} onClick={() => { if (locked) { flashLock(item.id); setMsg(`Bloqueado: você precisa de ${item.price} coins.`); return; } ownOrBuy(item); }} className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition ${active ? "border-neon-cyan/60 bg-neon-cyan/5" : "border-edge bg-[#1a1a1f] hover:border-ink-dim/40"}`}>
                    <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-[#111114]">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className={`h-full w-full object-contain p-2 ${locked ? "opacity-55 grayscale-[0.3]" : ""}`} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                      ) : (
                        <CosmeticArt kind={item.kind} code={item.code} className={`h-full w-full ${locked ? "opacity-55 grayscale-[0.3]" : ""}`} />
                      )}
                      {!owned && <span className="absolute right-2 top-2 rounded-md bg-black/70 px-1.5 py-1 font-body text-[10px] font-bold text-neon-amber">{item.price}</span>}
                      {item.tag && <span className="absolute left-2 top-2 rounded-md bg-neon-cyan/20 px-1.5 py-0.5 font-body text-[9px] font-bold text-neon-cyan">{item.tag}</span>}
                      {locked && <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 font-body text-[9px] font-bold text-red-200/90">BLOQUEADO</span>}
                    </div>
                    <p className="truncate font-body text-sm font-semibold text-ink">{item.name}</p>
                    <p className="font-body text-[11px] text-ink-dim">{owned ? (active ? "Equipado" : "Possuído") : locked ? `Faltam ${item.price - (me.coins ?? 0)} coins` : `Comprar • ${item.price} coins`}</p>
                    <LockFx show={lockedHit === item.id} label="Sem coins" />
                  </button>
                );
              })}
            </div>
            {msg && <p className="mt-3 font-body text-xs text-neon-amber">{msg}</p>}
          </div>
        </div>
      </div>
    );
  };

  const NameStyleScreen = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setSub(null)} className="grid h-9 w-9 place-items-center rounded-lg border border-edge bg-panel-2 text-ink-dim hover:text-ink"><X size={16} /></button>
        <div><p className="font-display text-lg font-bold text-ink">Estilo do nome exibido</p><p className="font-body text-xs text-ink-dim">Fonte, efeito e cor (preview ao vivo).</p></div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
        <div className="space-y-4">
          <PreviewCard big />
          <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
            <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Preview em mensagem</p>
            <div className="flex items-start gap-3 rounded-xl bg-[#111114] p-3">
              <Avatar user={previewUser} size={40} />
              <div>
                <p className={`font-display text-base font-bold ${profileFont ? `pf-font-${profileFont}` : ""}`} style={nameStyle()}>{displayName || me.username}</p>
                <p className="font-body text-sm text-ink-dim">será que alguém lê isso?</p>
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <p className="mb-3 font-body text-sm font-bold text-ink">Fonte</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {NAME_FONTS.map((f) => {
                const locked = f.id !== "default" && !canFont;
                return (
                  <button key={f.id} onClick={() => { if (locked) { flashLock(`font-${f.id}`); setMsg("Fonte bloqueada: requer VIP Ouro+."); return; } setProfileFont(f.id === "default" ? null : f.id); }} className={`relative overflow-hidden rounded-xl border px-2 py-3 text-center transition ${ (profileFont ?? "default") === f.id ? "border-neon-cyan/60 bg-neon-cyan/10" : "border-edge bg-[#1a1a1f] hover:border-ink-dim/40"} ${locked ? "opacity-70" : ""}`}>
                    <span className={`block text-xl text-ink ${f.id !== "default" ? `pf-font-${f.id}` : ""}`}>Gg</span>
                    <span className="mt-1 block font-body text-[10px] text-ink-dim">{f.label}</span>
                    <LockFx show={lockedHit === `font-${f.id}`} label="VIP Ouro+" />
                  </button>
                );
              })}
            </div>
            {!canFont && <p className="mt-2 font-body text-[11px] text-neon-amber">Fontes especiais: VIP Ouro+.</p>}
          </div>
          <div>
            <p className="mb-3 font-body text-sm font-bold text-ink">Efeitos</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {NAME_EFFECTS.map((fx) => (
                <button key={fx.id} onClick={() => setNameEffect(fx.id)} className={`rounded-xl border px-3 py-4 text-center font-display text-sm font-bold transition ${(nameEffect ?? "solid") === fx.id ? "border-neon-cyan/60 bg-neon-cyan/10" : "border-edge bg-[#1a1a1f] hover:border-ink-dim/40"}`}>
                  <span style={(() => { const base = nameColor || accent; const st: React.CSSProperties = { color: base }; if (fx.id === "gradient") { st.backgroundImage = `linear-gradient(90deg,${base},#fff)`; st.WebkitBackgroundClip = "text"; st.color = "transparent"; } if (fx.id === "neon") st.textShadow = `0 0 10px ${base}`; if (fx.id === "prism") { st.backgroundImage = "linear-gradient(90deg,#ff5ea8,#ffd36a,#7dffb2,#7dd3ff,#c084fc)"; st.WebkitBackgroundClip = "text"; st.color = "transparent"; } return st; })()}>{fx.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-3 font-body text-sm font-bold text-ink">Cor</p>
            <div className="flex flex-wrap gap-2">
              {NAME_COLORS.map((c) => (
                <button key={c.id} onClick={() => setNameColor(c.value)} className={`h-10 w-10 rounded-full border-2 transition ${(nameColor || "") === c.value ? "border-white scale-110" : "border-edge hover:scale-105"}`} style={{ background: c.value || "linear-gradient(135deg,#666,#999)" }} title={c.label} />
              ))}
              <label className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border-2 border-edge bg-[#1a1a1f] text-ink-dim hover:text-ink">
                +
                <input type="color" value={nameColor || accent} onChange={(e) => setNameColor(e.target.value)} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (sub === "nameStyle") return <Modal title="Perfil" onClose={onClose} wide xl><div className="max-h-[78vh] overflow-y-auto pr-1"><NameStyleScreen /></div></Modal>;
  if (sub === "decoration") return <Modal title="Perfil" onClose={onClose} wide xl><div className="max-h-[78vh] overflow-y-auto pr-1"><CosmeticPicker kind="decoration" title="Mudar decoração de avatar" /></div></Modal>;
  if (sub === "profileEffect") return <Modal title="Perfil" onClose={onClose} wide xl><div className="max-h-[78vh] overflow-y-auto pr-1"><CosmeticPicker kind="profileEffect" title="Alterar o efeito de perfil" /></div></Modal>;
  if (sub === "frame") return <Modal title="Perfil" onClose={onClose} wide xl><div className="max-h-[78vh] overflow-y-auto pr-1"><CosmeticPicker kind="frame" title="Alterar moldura de perfil" /></div></Modal>;
  if (sub === "nameplate") return <Modal title="Perfil" onClose={onClose} wide xl><div className="max-h-[78vh] overflow-y-auto pr-1"><CosmeticPicker kind="nameplate" title="Alterar placa de identificação" /></div></Modal>;

  const Row = ({ title, value, onClick, thumb }: { title: string; value: string; onClick: () => void; thumb?: React.ReactNode }) => (
    <button onClick={onClick} className={rowCls()}>
      <div className="flex min-w-0 items-center gap-3">
        {thumb}
        <div className="min-w-0">
          <p className="font-body text-sm font-semibold text-ink">{title}</p>
          <p className="truncate font-body text-xs text-ink-dim">{value}</p>
        </div>
      </div>
      <ChevronRight size={18} className="shrink-0 text-ink-dim" />
    </button>
  );

  return (
    <Modal title="Perfil" onClose={onClose} wide xl>
      <div className="max-h-[78vh] overflow-y-auto pr-1">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex gap-2 rounded-xl border border-edge bg-[#111114] p-1">
            <button onClick={() => setProfileTab("main")} className={`rounded-lg px-4 py-2 font-body text-sm font-semibold ${profileTab === "main" ? "bg-[#2b2d31] text-ink" : "text-ink-dim hover:text-ink"}`}>Perfil principal</button>
            <button onClick={() => setProfileTab("server")} className={`rounded-lg px-4 py-2 font-body text-sm font-semibold ${profileTab === "server" ? "bg-[#2b2d31] text-ink" : "text-ink-dim hover:text-ink"}`}>Perfis por servidor</button>
          </div>
          <button onClick={save} className="rounded-xl bg-neon-cyan/15 px-5 py-2.5 font-display text-[11px] font-bold tracking-widest text-neon-cyan uppercase ring-1 ring-neon-cyan/30 hover:bg-neon-cyan/20">Salvar</button>
        </div>

        {profileTab === "server" ? (
          <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-6 space-y-4">
            <div>
              <p className="font-display text-lg font-bold text-ink">Perfis por servidor</p>
              <p className="mt-2 font-body text-sm text-ink-dim">Defina um apelido diferente em cada servidor (s? aparece naquele servidor).</p>
            </div>
            <div className="space-y-3">
              {servers.filter((sv) => sv.memberIds.includes(me.id)).map((sv) => {
                const nick = (sv.nicknames ?? {})[me.id] ?? "";
                return (
                  <div key={sv.id} className="rounded-xl border border-edge bg-[#111114] p-3">
                    <p className="mb-2 font-body text-sm font-semibold text-ink">{sv.name}</p>
                    <div className="flex gap-2">
                      <input defaultValue={nick} placeholder={me.displayName} className="w-full rounded-lg border border-edge bg-[#0f0f12] px-3 py-2 font-body text-sm text-ink outline-none focus:border-neon-cyan/60" onBlur={(e) => setServerNickname?.(sv.id, me.id, e.target.value)} />
                      <button onClick={(e) => { const inp = (e.currentTarget.previousElementSibling as HTMLInputElement); setServerNickname?.(sv.id, me.id, inp?.value ?? ""); }} className="rounded-lg bg-neon-cyan/15 px-3 py-2 font-body text-xs font-bold text-neon-cyan ring-1 ring-neon-cyan/25">Salvar</button>
                    </div>
                  </div>
                );
              })}
              {servers.filter((sv) => sv.memberIds.includes(me.id)).length === 0 && <p className="font-body text-sm text-ink-dim">Voc? n?o est? em nenhum servidor.</p>}
            </div>
          </div>
        ) : (
        <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="space-y-3 xl:sticky xl:top-0 xl:self-start">
            <p className="font-body text-[11px] font-bold tracking-[0.18em] text-ink-dim uppercase">Pré-visualização</p>
            <PreviewCard big />
            <div className="rounded-xl border border-edge bg-[#1a1a1f] p-4">
              <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Presença</p>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-body text-xs text-ink-dim">App aberto = online • segundo plano = ausente • mudou de página/foco fora = ocupado • fechou = offline</p>
                <button type="button" onClick={() => updateSettings({ presenceMode: settings.presenceMode === "manual" ? "auto" : "manual" })} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${settings.presenceMode !== "manual" ? "bg-[var(--color-toggle)]" : "bg-edge"}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${settings.presenceMode !== "manual" ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STATUSES.map((s) => (
                  <button key={s.id} onClick={() => { setStatus(s.id as any); updateSettings({ presenceMode: "manual" }); }} className={`rounded-lg border px-3 py-2 text-left font-body text-xs font-semibold transition ${status === s.id ? "border-neon-cyan/60 bg-neon-cyan/10 text-ink" : "border-edge text-ink-dim hover:text-ink"}`}>
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <label className={labelCls()}>Nome exibido</label>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={32} className={inputCls()} placeholder="Seu nome" />
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="font-body text-[12px] font-bold text-ink/90">Estilos de nome exibido</label>
                <span className="rounded bg-neon-pink/20 px-1.5 py-0.5 font-body text-[9px] font-bold text-neon-pink">NOVO</span>
              </div>
              <button onClick={() => setSub("nameStyle")} className={rowCls()}>
                <div className="flex items-center gap-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-lg bg-[#111114] font-display text-lg font-bold ${profileFont ? `pf-font-${profileFont}` : ""}`} style={{ color: nameColor || accent }}>Gg</span>
                  <div>
                    <p className="font-body text-sm font-semibold text-ink">{(NAME_FONTS.find((f) => f.id === (profileFont ?? "default"))?.label ?? "Padrão")} + {(NAME_EFFECTS.find((f) => f.id === (nameEffect ?? "solid"))?.label ?? "Sólido")}</p>
                    <p className="font-body text-xs text-ink-dim">Experimente fontes e efeitos no seu nome</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-ink-dim" />
              </button>
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <label className={labelCls()}>Pronomes</label>
              <input value={pronouns} onChange={(e) => setPronouns(e.target.value)} maxLength={40} className={inputCls()} placeholder="ex.: ele/dele" />
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <p className={labelCls()}>Insígnias</p>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-edge bg-[#111114] px-3 py-3">
                {badges.length === 0 && <span className="font-body text-xs text-ink-dim">Sem insígnias ainda.</span>}
                {badges.map((b) => { const Icon = b.icon; return <span key={b.label} title={b.label} className="grid h-9 w-9 place-items-center rounded-full border border-edge bg-[#1a1a1f]" style={{ color: b.color }}><Icon size={17} /></span>; })}
                {myAchievements.map((a) => { const Icon = a.icon; return <span key={a.id} title={`${a.label} — ${a.desc}`} className="grid h-9 w-9 place-items-center rounded-full border" style={{ borderColor: `${a.color}66`, background: `${a.color}18`, color: a.color }}><Icon size={17} /></span>; })}
              </div>
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <label className={labelCls()}>Bio</label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={4} className={`${inputCls()} resize-none`} placeholder="Fale sobre você" />
              <p className="mt-2 text-right font-body text-[11px] text-ink-dim">{bio.length}/280</p>
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <p className={labelCls()}>Tema de perfil</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="rounded-xl border border-edge bg-[#111114] p-3">
                  <span className="mb-2 block font-body text-xs text-ink-dim">Primárias</span>
                  <div className="flex items-center gap-3"><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-10 w-14 cursor-pointer rounded border-0 bg-transparent" /><span className="font-mono text-xs text-ink-dim">{accent}</span></div>
                </label>
                <label className="rounded-xl border border-edge bg-[#111114] p-3">
                  <span className="mb-2 block font-body text-xs text-ink-dim">Cor do nome</span>
                  <div className="flex items-center gap-3"><input type="color" value={nameColor || accent} onChange={(e) => setNameColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded border-0 bg-transparent" /><span className="font-mono text-xs text-ink-dim">{nameColor || "padrão"}</span></div>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <Row title="Decoração de avatar" value={cosmeticById(decoOverlay)?.name ?? "Nenhum"} onClick={() => setSub("decoration")} thumb={<div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-[#111114]">{decoOverlay ? <img src={cosmeticById(decoOverlay)?.image} alt="" className="h-10 w-10 object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} /> : <span className="text-ink-dim">◎</span>}</div>} />
              <Row title="Efeito de perfil" value={cosmeticById(profileEffect)?.name ?? "Nenhum"} onClick={() => setSub("profileEffect")} thumb={<div className="grid h-12 w-12 place-items-center overflow-hidden rounded-lg bg-[#111114]">{profileEffect ? <img src={cosmeticById(profileEffect)?.image} alt="" className="h-10 w-10 object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} /> : <span className="text-ink-dim">✦</span>}</div>} />
              <Row title="Molduras de perfil" value={cosmeticById(frame)?.name ?? "Nenhum"} onClick={() => setSub("frame")} thumb={<div className="grid h-12 w-12 place-items-center overflow-hidden rounded-lg bg-[#111114]">{frame ? <img src={cosmeticById(frame)?.image} alt="" className="h-10 w-10 object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} /> : <span className="text-ink-dim">▢</span>}</div>} />
              <Row title="Placa de identificação" value={cosmeticById(nameplate)?.name ?? "Nenhum"} onClick={() => setSub("nameplate")} thumb={<div className="grid h-12 w-12 place-items-center overflow-hidden rounded-lg bg-[#111114] text-ink-dim">ID</div>} />
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <p className={labelCls()}>Tag do servidor</p>
              {myTags.length === 0 ? <p className="font-body text-xs text-ink-dim">Nenhum servidor com tag — impulsione um servidor até o nível 2 para desbloquear.</p> : (
                <div className="space-y-2">
                  {myTags.map((s) => (
                    <button key={s.id} onClick={() => toggleServerTag(s.id)} className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left ${me.activeTag === s.id ? "border-neon-cyan/50 bg-neon-cyan/10" : "border-edge bg-[#111114]"}`}>
                      <span className="font-body text-sm text-ink">{s.name} <span className="text-ink-dim">[{s.tag}]</span></span>
                      {me.activeTag === s.id && <Check size={16} className="text-neon-cyan" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-edge bg-[#1a1a1f] p-4">
              <p className={labelCls()}>ID do perfil</p>
              <button onClick={async () => { const link = `${window.location.origin}/add?u=${encodeURIComponent(me.username)}&t=${encodeURIComponent(me.tag ?? "0000")}`; try { await navigator.clipboard.writeText(link); } catch {} setCopiedId(true); setTimeout(() => setCopiedId(false), 1500); }} className="flex items-center gap-2 font-mono text-xs text-ink-dim hover:text-neon-cyan">
                {publicId(me)} {copiedId ? <Check size={12} className="text-neon-lime" /> : <Link2 size={12} />}
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </Modal>
  );
}
