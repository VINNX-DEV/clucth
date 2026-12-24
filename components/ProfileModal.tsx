"use client";

import { useRef, useState } from "react";
import { useStore, publicId } from "@/lib/store";
import { BANNERS } from "@/lib/banners";
import { giftById } from "@/lib/gifts";
import { Bot, Check, Code2, Copy, Crown, Film, Gem, ImagePlus, Link2, Rocket, Zap } from "lucide-react";
import { Avatar } from "./Avatar";
import { Modal } from "./Modals";
import { activeVipTier } from "@/lib/vip";
import { computeAchievements } from "@/lib/achievements";
import "./fonts.css";

const STATUSES = [
  { id: "online", label: "Online", color: "#e8e8e8" },
  { id: "idle", label: "Ausente", color: "#8a8a8a" },
  { id: "dnd", label: "Ocupado", color: "#ff4d5e" },
  { id: "offline", label: "Offline", color: "#333333" },
] as const;

export default function ProfileModal({ onClose }: { onClose: () => void }) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const servers = useStore((s) => s.servers);
  const updateProfile = useStore((s) => s.updateProfile);
  const toggleServerTag = useStore((s) => s.toggleServerTag);
  const messages = useStore((s) => s.messages);
  const friends = useStore((s) => s.friends);
  const me = users.find((u) => u.id === sessionId);
  const vipInfo = activeVipTier(me);
  const canFont = !!vipInfo?.animatedGifts; // VIP Ouro+
  const myAchievements = me
    ? computeAchievements(me, {
        msgCount: Object.values(messages).flat().filter((m) => m.authorId === me.id).length,
        friendCount: (friends[me.id] ?? []).length,
      })
    : [];

  const [displayName, setDisplayName] = useState(me?.displayName ?? "");
  const [bio, setBio] = useState(me?.bio ?? "");
  const [customStatus, setCustomStatus] = useState(me?.customStatus ?? "");
  const [tags, setTags] = useState(me?.tags.join(", ") ?? "");
  const [vip, setVip] = useState(me?.vip ?? false);
  const [banner, setBanner] = useState(me?.banner ?? "void");
  const [bannerUrl, setBannerUrl] = useState<string | null>(me?.bannerUrl ?? null);
  const [accent, setAccent] = useState(me?.accent ?? me?.color ?? "#e8e8e8");
  const [status, setStatus] = useState(me?.status ?? "online");
  const [entranceEffect, setEntranceEffect] = useState<string | null>(me?.entranceEffect ?? null);
  const [iconEffect, setIconEffect] = useState<string | null>(me?.iconEffect ?? null);
  const [blurColor, setBlurColor] = useState<string>(me?.blurColor ?? "#22d3ee");
  const [avatar, setAvatar] = useState<string | null>(me?.avatar ?? null);
  const [profileFont, setProfileFont] = useState<string | null>(me?.profileFont ?? null);
  const [bannerPos, setBannerPos] = useState<string>(me?.bannerPos ?? "50% 50%");
  const [bannerScale, setBannerScale] = useState<number>(me?.bannerScale ?? 1);
  const [cardStyle, setCardStyle] = useState<string>(me?.cardStyle ?? "classic");
  const [decoOverlay, setDecoOverlay] = useState<string | null>(me?.decoOverlay ?? null);
  const overlayRef = useRef<HTMLInputElement>(null);
  const [avatarDraft, setAvatarDraft] = useState<string | null>(null);
  const [avatarZoom, setAvatarZoom] = useState(1);
  const [avatarAngle, setAvatarAngle] = useState(0);
  const [avatarFx, setAvatarFx] = useState("none");
  const [tagInfo, setTagInfo] = useState<string | null>(null); // serverId do popover de tag
  const [copied, setCopied] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const bannerRef = useRef<HTMLInputElement>(null);

  const onMediaFile = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file || file.size > 5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result));
    reader.readAsDataURL(file);
  };

  const onAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // vídeo ou GIF: usa direto como avatar animado (canvas perderia a animação)
    if (file.type.startsWith("video/") || file.type === "image/gif") {
      onMediaFile(file, setAvatar);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      // abre o ajuste (zoom, ângulo, efeito) antes de aplicar
      setAvatarDraft(String(reader.result));
      setAvatarZoom(1);
      setAvatarAngle(0);
      setAvatarFx("none");
    };
    reader.readAsDataURL(file);
  };

  const applyAvatarDraft = () => {
    if (!avatarDraft) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext("2d")!;
      const filters: Record<string, string> = {
        none: "none",
        glitch: "hue-rotate(90deg) contrast(1.4)",
        lgbtqi: "hue-rotate(180deg) saturate(2)",
        hacker: "hue-rotate(90deg) saturate(2) brightness(0.9)",
        sad: "grayscale(1) brightness(0.8)",
        fogo: "sepia(1) saturate(4) hue-rotate(-20deg)",
        chuva: "hue-rotate(200deg) brightness(0.9)",
        raio: "contrast(1.8) brightness(1.2)",
      };
      ctx.filter = filters[avatarFx] ?? "none";
      ctx.translate(64, 64);
      ctx.rotate((avatarAngle * Math.PI) / 180);
      ctx.scale(avatarZoom, avatarZoom);
      const s = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, -64, -64, 128, 128);
      setAvatar(canvas.toDataURL("image/png"));
      setAvatarDraft(null);
    };
    img.src = avatarDraft;
  };

  if (!me) return null;

  // insígnias derivadas do perfil/cargo
  const badges: { icon: typeof Crown; label: string; color: string }[] = [
    ...(me.isOwner ? [{ icon: Crown, label: "Owner", color: "#f0f0f0" }] : []),
    ...(me.isDev ? [{ icon: Code2, label: "Dev", color: "#22d3ee" }] : []),
    ...(me.username === "clutchbot" ? [{ icon: Bot, label: "Bot", color: "#a78bfa" }] : []),
    ...(me.vip ? [{ icon: Gem, label: "VIP", color: "#facc15" }] : []),
    ...((me.boosts?.length ?? 0) > 0 ? [{ icon: Rocket, label: "Impulsionador", color: "#fb923c" }] : []),
  ];

  // tags de clã dos servidores onde sou membro
  const myTags = servers.filter((s) => s.tag && s.memberIds.includes(me.id));
  const tagSrv = myTags.find((s) => s.id === tagInfo) ?? null;
  const tagInvite = tagSrv?.invites[0]?.code ?? null;
  const tagLink = tagInvite ? `${typeof window !== "undefined" ? window.location.origin : ""}/invite/${tagInvite}` : null;

  const save = () => {
    updateProfile({
      displayName: displayName.trim() || me.username,
      bio: bio.trim(),
      customStatus: customStatus.trim(),
      tags: tags
        .split(",")
        .map((t) => t.trim().toUpperCase())
        .filter(Boolean)
        .slice(0, 4),
      vip,
      banner,
      bannerUrl,
      accent,
      status,
      avatar,
      entranceEffect,
      iconEffect,
      blurColor,
      profileFont,
      bannerPos,
      bannerScale,
      cardStyle,
      decoOverlay,
    });
    onClose();
  };

  const bannerIsVideo = !!bannerUrl?.startsWith("data:video");
  const bannerIsMedia = !!bannerUrl;

  return (
    <Modal title="Seu perfil" onClose={onClose} wide>
      <div className="-mx-6 -mt-6 relative mb-5 h-40 overflow-hidden rounded-t-2xl">
        {/* brilho/blur do perfil na cor escolhida */}
        <div
          className="pointer-events-none absolute inset-0 z-10 opacity-60"
          style={{ background: `radial-gradient(ellipse at 50% 100%, ${blurColor}55, transparent 70%)` }}
        />
        {bannerIsMedia ? (
          bannerIsVideo ? (
            <video
              src={bannerUrl!}
              autoPlay muted loop playsInline
              className="h-full w-full object-cover"
              style={{ objectPosition: bannerPos, transform: `scale(${bannerScale})` }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bannerUrl!}
              alt="banner"
              className="h-full w-full object-cover"
              style={{ objectPosition: bannerPos, transform: `scale(${bannerScale})` }}
            />
          )
        ) : (
          <div className="h-full w-full" style={{ background: BANNERS[banner]?.css ?? BANNERS.void.css }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-panel/80 via-transparent to-transparent" />
        <button
          type="button"
          onClick={() => bannerRef.current?.click()}
          className="absolute right-2 bottom-2 flex items-center gap-1 rounded-lg border border-edge bg-abyss/80 px-2 py-1 font-display text-[9px] font-bold tracking-widest text-ink-dim uppercase backdrop-blur transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
        >
          <Film size={10} /> banner personalizada
        </button>
        <input
          ref={bannerRef}
          type="file"
          accept="image/*,video/mp4,video/webm"
          className="hidden"
          onChange={(e) => { onMediaFile(e.target.files?.[0], setBannerUrl); e.target.value = ""; }}
        />
      </div>
      <div className="-mt-14 mb-4 flex flex-col items-center gap-2">
        <div
          className={`rounded-full border-4 border-panel bg-void p-1 ${
            iconEffect === "pulse" ? "animate-pulse" : iconEffect === "spin" ? "animate-spin" : ""
          }`}
          style={{
            boxShadow:
              iconEffect === "glow" || iconEffect === "pulse" || iconEffect === "spin"
                ? `0 0 24px ${blurColor}, 0 0 48px ${blurColor}66`
                : iconEffect === "rainbow"
                  ? "0 0 24px #f472b6, 0 0 48px #22d3ee"
                  : undefined,
          }}
        >
          <Avatar user={{ ...me, displayName, color: me.color, status, avatar }} size={96} />
        </div>
        <div className="flex items-center gap-2">
          <label className="btn-ghost cursor-pointer rounded-lg px-3 py-1 font-display text-[10px] font-bold tracking-widest uppercase">
            <ImagePlus size={12} className="mr-1 inline" /> Trocar avatar
            <input type="file" accept="image/*,video/mp4,video/webm" className="hidden" onChange={onAvatarFile} />
          </label>
          {avatar && (
            <button
              onClick={() => setAvatar(null)}
              className="font-body text-[11px] text-ink-dim hover:text-neon-red"
            >
              remover
            </button>
          )}
          {avatar?.startsWith("data:video") && (
            <span className="font-body text-[10px] text-neon-cyan">avatar em vídeo</span>
          )}
        </div>
        {avatarDraft && (
          <div className="w-full max-w-sm rounded-xl border border-neon-cyan/30 bg-abyss/60 p-3">
            <p className="mb-2 text-center font-body text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Ajustar foto</p>
            <div className="mb-3 flex justify-center">
              <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-edge">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarDraft}
                  alt="preview"
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${avatarZoom}) rotate(${avatarAngle}deg)`,
                    filter: avatarFx === "none" ? undefined : avatarFx === "sad" ? "grayscale(1) brightness(0.8)" : avatarFx === "fogo" ? "sepia(1) saturate(4) hue-rotate(-20deg)" : avatarFx === "lgbtqi" ? "hue-rotate(180deg) saturate(2)" : avatarFx === "hacker" ? "hue-rotate(90deg) saturate(2)" : avatarFx === "chuva" ? "hue-rotate(200deg)" : avatarFx === "raio" ? "contrast(1.8) brightness(1.2)" : "hue-rotate(90deg) contrast(1.4)",
                  }}
                />
              </div>
            </div>
            <label className="mb-1 block font-body text-[10px] text-ink-dim">Zoom {avatarZoom.toFixed(1)}x</label>
            <input type="range" min={1} max={2.5} step={0.1} value={avatarZoom} onChange={(e) => setAvatarZoom(Number(e.target.value))} className="mb-2 w-full accent-neon-cyan" />
            <label className="mb-1 block font-body text-[10px] text-ink-dim">Ângulo {avatarAngle}°</label>
            <input type="range" min={-180} max={180} step={5} value={avatarAngle} onChange={(e) => setAvatarAngle(Number(e.target.value))} className="mb-2 w-full accent-neon-cyan" />
            <label className="mb-1 block font-body text-[10px] text-ink-dim">Efeito</label>
            <select value={avatarFx} onChange={(e) => setAvatarFx(e.target.value)} className="neon-input mb-3 w-full rounded-lg px-2 py-1.5 font-body text-xs text-ink">
              <option value="none">Nenhum</option>
              <option value="glitch">Glitch</option>
              <option value="lgbtqi">LGBTQI+</option>
              <option value="hacker">Hacker</option>
              <option value="sad">Sad</option>
              <option value="fogo">Fogo</option>
              <option value="chuva">Chuva</option>
              <option value="raio">Raio</option>
            </select>
            <div className="flex gap-2">
              <button type="button" onClick={applyAvatarDraft} className="btn-neon flex-1 rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase">Aplicar</button>
              <button type="button" onClick={() => setAvatarDraft(null)} className="btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase">Cancelar</button>
            </div>
          </div>
        )}
        <div className="text-center">
          <p className={`font-display text-lg font-bold tracking-wider ${profileFont ? `pf-font-${profileFont}` : ""}`} style={{ color: me.color }}>
            {displayName || me.username}
          </p>
          <button
            onClick={async () => {
              const link = `${window.location.origin}/add?u=${encodeURIComponent(me.username)}&t=${encodeURIComponent(me.tag ?? "0000")}`;
              try { await navigator.clipboard.writeText(link); } catch { /* ignore */ }
              setCopiedId(true);
              setTimeout(() => setCopiedId(false), 1500);
            }}
            title="Copiar link de amigo — clique para copiar"
            className="group flex items-center gap-1.5 font-mono text-[10px] text-ink-dim transition-colors hover:text-neon-cyan"
          >
            {publicId(me)}
            {copiedId ? <Check size={10} className="text-neon-lime" /> : <Link2 size={10} className="opacity-0 transition-opacity group-hover:opacity-100" />}
          </button>
        </div>
        {badges.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {badges.map((b) => {
              const Icon = b.icon;
              return (
                <span
                  key={b.label}
                  title={b.label}
                  className="flex items-center gap-1 rounded-md border border-edge bg-abyss/60 px-1.5 py-0.5"
                >
                  <Icon size={11} style={{ color: b.color }} />
                  <span className="font-body text-[9px] font-bold tracking-widest text-ink-dim uppercase">{b.label}</span>
                </span>
              );
            })}
          </div>
        )}
        <p className="flex items-center gap-1 font-body text-[11px] text-ink-dim">
          <Zap size={11} className="fill-neon-amber text-neon-amber" />
          clutch impulse: <b className="text-ink">{me.impulse ?? 0}</b>
          {(me.boosts?.length ?? 0) > 0 && <span className="text-ink-dim/60">· impulsionou {me.boosts!.length} servidor(es)</span>}
        </p>
        {myAchievements.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {myAchievements.map((a) => {
              const Icon = a.icon;
              return (
                <span
                  key={a.id}
                  title={`${a.label} — ${a.desc}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full border"
                  style={{ borderColor: `${a.color}66`, background: `${a.color}18`, color: a.color }}
                >
                  <Icon size={14} />
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Nome de exibição
          </label>
          <input
            className="neon-input w-full rounded-lg px-3 py-2 font-body text-base text-ink"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={24}
          />
        </div>

        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Bio
          </label>
          <textarea
            className="neon-input w-full resize-none rounded-lg px-3 py-2 font-body text-base text-ink"
            rows={2}
            placeholder="conte algo sobre você…"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={140}
          />
        </div>

        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Status personalizado
          </label>
          <input
            className="neon-input w-full rounded-lg px-3 py-2 font-body text-base text-ink"
            placeholder="ex: transmitindo, no grind…"
            value={customStatus}
            onChange={(e) => setCustomStatus(e.target.value)}
            maxLength={40}
          />
        </div>

        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Tags (separadas por vírgula)
          </label>
          <input
            className="neon-input w-full rounded-lg px-3 py-2 font-body text-base text-ink"
            placeholder="DEV, MEMES, VIP"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        {/* tags de clã dos servidores */}
        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Tags de servidor
          </label>
          {myTags.length === 0 ? (
            <p className="rounded-lg border border-edge/60 bg-abyss/30 px-3 py-2 font-body text-[11px] text-ink-dim/60">
              nenhum servidor com tag — impulsione um servidor até o nível 2 pra desbloquear
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {myTags.map((s) => {
                  const equipped = me.activeTag === s.id;
                  const tc = s.tagColor ?? "#22d3ee";
                  return (
                    <button
                      key={s.id}
                      onClick={() => setTagInfo(tagInfo === s.id ? null : s.id)}
                      className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold tracking-wider transition-all ${
                        equipped
                          ? "border-neon-lime/70 bg-neon-lime/15 text-neon-lime"
                          : tagInfo === s.id
                            ? "border-neon-amber/70 bg-neon-amber/15 text-neon-amber"
                            : "border-edge bg-abyss/50 text-ink-dim hover:border-neon-amber/40 hover:text-ink"
                      }`}
                      style={equipped ? { borderColor: tc, color: tc, background: `${tc}22` } : undefined}
                    >
                      {s.tagEmoji ? `${s.tagEmoji} ` : ""}[{s.tag}]
                    </button>
                  );
                })}
              </div>
              {tagSrv && (
                <div className="rounded-xl border border-neon-amber/30 bg-neon-amber/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-xs font-bold tracking-wider text-ink uppercase">{tagSrv.name}</p>
                      <p className="font-body text-[10px] text-ink-dim">
                        {tagSrv.memberIds.length} membros · Nv {tagSrv.level ?? 0}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        onClick={() => toggleServerTag(tagSrv.id)}
                        className={`rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase transition-all ${
                          me.activeTag === tagSrv.id
                            ? "border border-neon-lime/60 bg-neon-lime/15 text-neon-lime"
                            : "btn-ghost"
                        }`}
                      >
                        {me.activeTag === tagSrv.id ? "equipada ✓" : "equipar"}
                      </button>
                      {tagLink && (
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(tagLink).catch(() => {});
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                          }}
                          className="btn-ghost flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
                        >
                          {copied ? <Check size={10} className="text-neon-lime" /> : <Copy size={10} />}
                          {copied ? "copiado" : "copiar convite"}
                        </button>
                      )}
                    </div>
                  </div>
                  {tagLink && (
                    <a
                      href={tagLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 block truncate font-mono text-[10px] text-neon-cyan hover:underline"
                    >
                      {tagLink}
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Banner
          </label>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(BANNERS).map(([key, b]) => (
              <button
                key={key}
                onClick={() => setBanner(key)}
                className={`h-10 rounded-lg transition-all ${banner === key ? "ring-2 ring-neon-cyan glow-cyan scale-105" : "opacity-70 hover:opacity-100"}`}
                style={{ background: b.css }}
                title={b.label}
              />
            ))}
          </div>
          {bannerUrl && (
            <button
              type="button"
              onClick={() => setBannerUrl(null)}
              className="mt-2 font-body text-[11px] text-ink-dim hover:text-neon-red"
            >
              remover banner personalizada (volta pro gradiente)
            </button>
          )}
        </div>

        {/* presentes recebidos */}
        {(me.gifts?.length ?? 0) > 0 && (
          <div>
            <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
              Presentes recebidos ({me.gifts!.length})
            </label>
            <div className="grid grid-cols-4 gap-2">
              {me.gifts!.slice(-8).reverse().map((g) => {
                const def = giftById(g.giftId);
                if (!def) return null;
                const from = users.find((u) => u.id === g.fromId);
                const Icon = def.icon;
                const animated = "animated" in def && def.animated;
                return (
                  <div
                    key={g.id}
                    title={`${def.name} de ${from?.displayName ?? "?"}`}
                    className={`flex flex-col items-center gap-1 rounded-lg border border-edge bg-abyss/40 px-1 py-2 ${animated ? "animate-bounce" : ""}`}
                  >
                    <Icon size={18} style={{ color: def.color }} />
                    <span className="font-body text-[9px] text-ink-dim">{def.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Cor de destaque
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[
              "#e8e8e8", "#f87171", "#fb923c", "#facc15", "#4ade80",
              "#22d3ee", "#60a5fa", "#a78bfa", "#f472b6", "#f0f0f0",
            ].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAccent(c)}
                className={`h-7 w-7 rounded-full transition-transform ${accent === c ? "scale-110 ring-2 ring-white/70" : "opacity-70 hover:opacity-100"}`}
                style={{ background: c, boxShadow: `0 0 8px ${c}66` }}
                title={c}
              />
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-edge bg-abyss/40 p-3">
          <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Banner, cartão e moldura</p>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Posição do banner</label>
              <div className="grid grid-cols-3 gap-1.5">
                {["0% 50%", "50% 50%", "100% 50%", "50% 0%", "50% 100%", "0% 0%"].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setBannerPos(p)}
                    className={`rounded-lg border px-2 py-1 font-body text-[10px] transition-all ${
                      bannerPos === p ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Escala do banner ({bannerScale.toFixed(1)}x)</label>
              <input
                type="range"
                min={1}
                max={2}
                step={0.1}
                value={bannerScale}
                onChange={(e) => setBannerScale(Number(e.target.value))}
                className="w-full accent-neon-cyan"
              />
            </div>
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Cartão de perfil</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "classic", label: "Classic" },
                  { id: "neon", label: "Neon" },
                  { id: "premium", label: "Premium" },
                  { id: "minimal", label: "Minimal" },
                  { id: "cyber", label: "Cyber" },
                  { id: "royal", label: "Royal" },
                  { id: "dark", label: "Dark" },
                  { id: "animated", label: "Animated" },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCardStyle(c.id)}
                    className={`rounded-lg border px-2.5 py-1 font-body text-[11px] transition-all ${
                      cardStyle === c.id ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Moldura animada (GIF)</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => overlayRef.current?.click()}
                  className="btn-ghost rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
                >
                  Enviar GIF
                </button>
                {decoOverlay && (
                  <button
                    type="button"
                    onClick={() => setDecoOverlay(null)}
                    className="btn-ghost rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
                  >
                    Remover
                  </button>
                )}
                <input
                  ref={overlayRef}
                  type="file"
                  accept="image/gif,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (f.size > 500 * 1024) return;
                    const r = new FileReader();
                    r.onload = () => setDecoOverlay(String(r.result));
                    r.readAsDataURL(f);
                  }}
                />
              </div>
              <p className="mt-1 font-body text-[10px] text-ink-dim/60">GIF/PNG com transparência sobre o avatar (máx 500KB).</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-edge bg-abyss/40 p-3">
          <p className="mb-2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">Decoração do perfil</p>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Efeito de entrada</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: null, label: "Nenhum" },
                  { id: "neon", label: "✨ Neon" },
                  { id: "fogo", label: "🔥 Fogo" },
                  { id: "gelo", label: "❄️ Gelo" },
                  { id: "trovao", label: "⚡ Trovão" },
                ].map((e) => (
                  <button
                    key={e.label}
                    type="button"
                    onClick={() => setEntranceEffect(e.id)}
                    className={`rounded-lg border px-2.5 py-1 font-body text-[11px] transition-all ${
                      entranceEffect === e.id ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                    }`}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Efeito de ícone</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: null, label: "Nenhum" },
                  { id: "glow", label: "Brilho" },
                  { id: "pulse", label: "Pulso" },
                  { id: "spin", label: "Giro" },
                  { id: "rainbow", label: "Arco-íris" },
                ].map((e) => (
                  <button
                    key={e.label}
                    type="button"
                    onClick={() => setIconEffect(e.id)}
                    className={`rounded-lg border px-2.5 py-1 font-body text-[11px] transition-all ${
                      iconEffect === e.id ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan" : "border-edge text-ink-dim hover:text-ink"
                    }`}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Cor do blur do perfil</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={blurColor}
                  onChange={(e) => setBlurColor(e.target.value)}
                  className="h-8 w-12 cursor-pointer rounded-lg border border-edge bg-abyss/60"
                />
                <span className="font-mono text-[11px] text-ink-dim">{blurColor}</span>
              </div>
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1.5 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                Fonte do perfil
                {!canFont && <span className="text-neon-amber" title="Exclusivo VIP Ouro+">🔒 Ouro+</span>}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: null, label: "Padrão", cls: "" },
                  { id: "bebas", label: "Bebas", cls: "pf-font-bebas" },
                  { id: "pacifico", label: "Pacifico", cls: "pf-font-pacifico" },
                  { id: "press", label: "Press", cls: "pf-font-press" },
                  { id: "lobster", label: "Lobster", cls: "pf-font-lobster" },
                  { id: "playfair", label: "Playfair", cls: "pf-font-playfair" },
                ].map((f) => {
                  const locked = !!f.id && !canFont;
                  return (
                    <button
                      key={f.label}
                      type="button"
                      disabled={locked}
                      onClick={() => !locked && setProfileFont(f.id)}
                      title={locked ? "🔒 Exclusivo para VIP Ouro ou superior" : f.label}
                      className={`rounded-lg border px-2.5 py-1 text-[12px] transition-all ${f.cls} ${
                        locked
                          ? "cursor-not-allowed border-neon-amber/40 bg-neon-amber/5 text-neon-amber/60"
                          : profileFont === f.id
                            ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan"
                            : "border-edge text-ink-dim hover:text-ink"
                      }`}
                    >
                      {locked && <span className="mr-1">🔒</span>}
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase">
            Status
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {STATUSES.map((s) => (
              <button
                key={s.id}
                onClick={() => setStatus(s.id)}
                className={`rounded-lg border px-1 py-1.5 font-body text-[11px] font-semibold transition-all ${
                  status === s.id ? "border-transparent text-void" : "border-edge text-ink-dim hover:text-ink"
                }`}
                style={status === s.id ? { background: s.color } : {}}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <p className="font-body text-[11px] leading-relaxed text-ink-dim/70">
          VIP, Owner e Dev são concedidos pelos painéis admin — não pode auto-atribuir.
        </p>

        <button
          onClick={save}
          className="btn-neon w-full rounded-xl py-2.5 font-display text-xs font-bold tracking-[0.25em] uppercase"
        >
          Salvar perfil
        </button>
      </div>
    </Modal>
  );
}
