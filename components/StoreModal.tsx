"use client";

import { useState } from "react";
import { useStore, isVipActive } from "@/lib/store";
import { DAILY_COINS, LOGIN_STREAK_BONUS, SERVER_TEMPLATES, SHOP_ITEMS, type ShopItem } from "@/lib/shop";
import { COSMETICS, cosmeticById, cosmeticsByKind, type CosmeticItem, type CosmeticKind } from "@/lib/cosmetics";
import { Modal } from "./Modals";
import LockFx from "./LockFx";
import { Coins, Crown, Flame, Timer, TrendingUp, X, Zap } from "lucide-react";
import CosmeticArt from "./CosmeticArt";

type Tab = "decorations" | "profileEffects" | "frames" | "nameplates" | "vip" | "fidelidade" | "templates";

const TABS: { id: Tab; label: string }[] = [
  { id: "decorations", label: "Decorações" },
  { id: "profileEffects", label: "Efeitos de perfil" },
  { id: "frames", label: "Molduras" },
  { id: "nameplates", label: "Placas" },
  { id: "vip", label: "VIP / Pass" },
  { id: "fidelidade", label: "Fidelidade" },
  { id: "templates", label: "Templates" },
];

const kindForTab = (t: Tab): CosmeticKind | null =>
  t === "decorations" ? "decoration" : t === "profileEffects" ? "profileEffect" : t === "frames" ? "frame" : t === "nameplates" ? "nameplate" : null;

export default function StoreModal({ onClose }: { onClose: () => void }) {
  const me = useStore((s) => s.users.find((u) => u.id === s.sessionId));
  const claimDailyCoins = useStore((s) => s.claimDailyCoins);
  const buyItem = useStore((s) => s.buyItem);
  const [msg, setMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("decorations");
  const [previewTpl, setPreviewTpl] = useState<string | null>(null);
  const [lockedHit, setLockedHit] = useState<string | null>(null);
  const flashLock = (id: string) => { setLockedHit(id); window.setTimeout(() => setLockedHit((v) => (v === id ? null : v)), 1200); };

  if (!me) return null;
  const coins = me.coins ?? 0;
  const vip = isVipActive(me);
  const streak = me.loginStreak ?? 0;
  const canClaim = !me.lastDailyTs || Date.now() - me.lastDailyTs >= 20 * 3600000;
  const owned = (id: string, price: number) => (me.decorations ?? []).includes(id) || price === 0;
  const equipped = (item: CosmeticItem) =>
    (item.kind === "decoration" && me.decoOverlay === item.id) ||
    (item.kind === "frame" && me.frame === item.id) ||
    (item.kind === "profileEffect" && me.profileEffect === item.id) ||
    (item.kind === "nameplate" && me.nameplate === item.id);

  const act = (fn: () => string | null, ok: string) => { const err = fn(); setMsg(err ?? ok); };

  const cosmeticKind = kindForTab(tab);
  const cosmeticItems = cosmeticKind ? cosmeticsByKind(cosmeticKind) : [];
  const shopItems = SHOP_ITEMS.filter((i) => tab === "vip" ? (i.kind === "vip" || i.kind === "pass") : tab === "templates" ? i.kind === "template" : false);

  const CosmeticCard = ({ item, big = false }: { item: CosmeticItem; big?: boolean }) => {
    const isOwned = owned(item.id, item.price);
    const isEq = equipped(item);
    const locked = !isOwned && coins < item.price;
    const showLock = lockedHit === item.id;
    return (
      <button
        onClick={() => {
          if (locked) { flashLock(item.id); setMsg(`"${item.name}" bloqueado — você precisa de ${item.price} coins.`); return; }
          act(() => buyItem(item.id), isOwned ? (isEq ? "Desequipado" : `"${item.name}" equipado!`) : `"${item.name}" adquirido!`);
        }}
        className={`group relative overflow-hidden rounded-2xl border text-left transition ${isEq ? "border-neon-cyan/60 bg-[#171c22] shadow-[0_0_0_1px_rgba(34,211,238,.25)]" : "border-edge bg-[#141418] hover:border-ink-dim/40 hover:bg-[#19191f]"}`}
      >
        <div className={`relative overflow-hidden bg-[radial-gradient(circle_at_50%_30%,#2a2a32,#111114_70%)] ${big ? "aspect-[4/4.8]" : "aspect-square"}`}>
          {item.image ? (
            <img src={item.image} alt={item.name} className={`h-full w-full object-contain p-4 transition duration-300 group-hover:scale-[1.03] ${locked ? "opacity-60 grayscale-[0.3]" : ""}`} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
          ) : (
            <CosmeticArt kind={item.kind} code={item.code} className={`h-full w-full ${locked ? "opacity-50 grayscale-[0.3]" : ""}`} />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          {item.tag && <span className="absolute left-3 top-3 z-10 rounded-md bg-neon-cyan/20 px-2 py-1 font-body text-[10px] font-bold text-neon-cyan">{item.tag}</span>}
          {isEq && <span className="absolute right-3 top-3 z-10 rounded-md bg-neon-cyan/20 px-2 py-1 font-body text-[10px] font-bold text-neon-cyan">Equipado</span>}
          {!isOwned && !isEq && <span className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white/80">🔒</span>}
          {isOwned && !isEq && <span className="absolute right-3 top-3 z-10 rounded-md bg-white/10 px-2 py-1 font-body text-[10px] font-bold text-ink">Possuído</span>}
          {locked && <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-black/40 to-transparent" />}
        </div>
        <div className="p-4">
          <p className="truncate font-body text-sm font-semibold text-ink">{item.name}</p>
          <div className="mt-1 flex items-center gap-1.5 font-body text-sm text-ink-dim">
            <Coins size={14} className="text-neon-amber" />
            <span className={isOwned ? "text-ink-dim/60 line-through" : "text-neon-amber font-semibold"}>{item.price}</span>
            {isOwned && <span className="ml-1 text-neon-lime">possui</span>}
            {locked && <span className="ml-auto font-body text-[11px] text-red-300/80">bloqueado</span>}
          </div>
        </div>
        <LockFx show={showLock} label="Bloqueado" />
      </button>
    );
  };

  const ShopCard = ({ item }: { item: ShopItem }) => {
    const afford = coins >= item.cost;
    const canPreview = item.kind === "template" && !!item.templateId;
    const showLock = lockedHit === item.id;
    return (
      <div className="relative overflow-hidden rounded-2xl border border-edge bg-[#141418]">
        <div className="flex items-center gap-3 border-b border-edge/60 p-4">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#1f1f25] text-2xl">{item.icon}</span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-wide text-ink uppercase">{item.name}</p>
            <p className="flex items-center gap-1 font-body text-sm font-semibold text-neon-amber"><Coins size={13} /> {item.cost}</p>
          </div>
        </div>
        <div className="p-4">
          <p className="min-h-[40px] font-body text-sm text-ink-dim">{item.desc}</p>
          <div className="mt-4 flex gap-2">
            {canPreview && <button onClick={() => setPreviewTpl(item.templateId!)} className="rounded-lg border border-edge px-3 py-2 font-body text-xs font-semibold text-ink-dim hover:text-ink">Ver</button>}
            <button onClick={() => { if (!afford) { flashLock(item.id); setMsg(`"${item.name}" bloqueado — você precisa de ${item.cost} coins.`); return; } act(() => buyItem(item.id), `"${item.name}" adquirido!`); }} className={`flex-1 rounded-lg px-3 py-2 font-display text-[10px] font-bold tracking-widest uppercase ring-1 ${afford ? "bg-neon-cyan/15 text-neon-cyan ring-neon-cyan/25 hover:bg-neon-cyan/20" : "bg-white/5 text-ink-dim ring-white/10"}`}>{afford ? "Comprar" : "Bloqueado"}</button>
          </div>
        </div>
        <LockFx show={showLock} label="Bloqueado" />
      </div>
    );
  };

  return (
    <Modal title="Loja" onClose={onClose} wide xl>
      <div className="max-h-[80vh] space-y-5 overflow-y-auto pr-1">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge bg-[#151519] p-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-neon-amber/10 text-neon-amber"><Coins size={24} /></div>
            <div>
              <p className="font-display text-2xl font-black text-ink">{coins} <span className="text-base font-bold text-ink-dim">coins</span></p>
              <p className="font-body text-xs text-ink-dim">Saldo disponível para cosméticos e upgrades</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-neon-orange/30 bg-neon-orange/10 px-3 py-2 font-body text-xs font-semibold text-neon-orange"><Flame size={14} /> {streak} dias</div>
            <button onClick={() => act(claimDailyCoins, `+${DAILY_COINS} coins resgatados!`)} disabled={!canClaim} className="flex items-center gap-2 rounded-xl border border-neon-lime/30 bg-neon-lime/10 px-4 py-2 font-body text-xs font-bold text-neon-lime disabled:opacity-40">
              <Timer size={14} /> {canClaim ? `Resgatar +${DAILY_COINS}` : "Já resgatado"}
            </button>
          </div>
        </div>

        {vip && (
          <div className="flex items-center gap-2 rounded-xl border border-neon-amber/30 bg-neon-amber/10 px-4 py-3 font-body text-sm font-semibold text-neon-amber"><Crown size={16} /> VIP ativo — benefícios liberados.</div>
        )}

        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); setMsg(null); }} className={`rounded-xl px-4 py-2.5 font-body text-sm font-semibold transition ${tab === t.id ? "bg-neon-cyan/15 text-neon-cyan ring-1 ring-neon-cyan/30" : "bg-[#1a1a1f] text-ink-dim hover:text-ink"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {msg && <p className={`rounded-xl border px-4 py-3 font-body text-sm ${/insuficientes|encontrado|Erro/i.test(msg) ? "border-neon-red/30 bg-neon-red/10 text-neon-red" : "border-neon-lime/30 bg-neon-lime/10 text-neon-lime"}`}>{msg}</p>}

        {cosmeticKind && (
          <>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-2xl font-black tracking-wide text-ink">{TABS.find((t) => t.id === tab)?.label}</p>
                <p className="mt-1 font-body text-sm text-ink-dim">Cosméticos em estilo asset (PNG/VFX). Depois você sobe as imagens reais e eles aparecem aqui.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {cosmeticItems.map((item) => <CosmeticCard key={item.id} item={item} big />)}
            </div>
          </>
        )}

        {tab === "vip" && (
          <div className="space-y-4">
            <div>
              <p className="font-display text-2xl font-black tracking-wide text-ink">VIP & Pass</p>
              <p className="mt-1 font-body text-sm text-ink-dim">Upgrades de conta e benefícios.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shopItems.map((item) => <ShopCard key={item.id} item={item} />)}
            </div>
          </div>
        )}

        {tab === "fidelidade" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-neon-amber/30 bg-gradient-to-br from-neon-amber/10 via-transparent to-neon-orange/10 p-6 text-center">
              <Flame size={30} className="mx-auto mb-2 text-neon-orange" />
              <p className="font-display text-3xl font-black text-neon-amber">{streak} {streak === 1 ? "dia" : "dias"}</p>
              <p className="font-body text-xs tracking-widest text-ink-dim uppercase">sequência de login</p>
              <p className="mt-2 font-body text-sm text-ink-dim">{LOGIN_STREAK_BONUS}</p>
              <button onClick={() => act(claimDailyCoins, `+${DAILY_COINS} coins resgatados!`)} disabled={!canClaim} className="mt-4 rounded-xl bg-neon-cyan/15 px-6 py-3 font-display text-[11px] font-bold tracking-widest text-neon-cyan uppercase ring-1 ring-neon-cyan/25 disabled:opacity-40">{canClaim ? `Resgatar +${DAILY_COINS} coins` : "Já resgatado"}</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {[1, 3, 7, 14, 30].map((d) => (
                <div key={d} className={`rounded-xl border px-4 py-4 text-center ${streak >= d ? "border-neon-lime/50 bg-neon-lime/10" : "border-edge bg-[#141418]"}`}>
                  <p className="font-display text-lg font-bold text-ink">{d}d</p>
                  <p className="font-body text-xs text-ink-dim">+{Math.min(300, 50 + 25 * d)} coins</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "templates" && (
          <div className="space-y-4">
            <div>
              <p className="font-display text-2xl font-black tracking-wide text-ink">Templates de servidor</p>
              <p className="mt-1 font-body text-sm text-ink-dim">Modelos prontos para criar sua comunidade.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shopItems.map((item) => <ShopCard key={item.id} item={item} />)}
            </div>
            {previewTpl && SERVER_TEMPLATES[previewTpl] && (
              <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setPreviewTpl(null)}>
                <div className="w-full max-w-lg rounded-2xl border border-edge bg-[#151519] p-5" onClick={(e) => e.stopPropagation()}>
                  <div className="mb-4 flex items-center justify-between"><p className="font-display text-lg font-bold text-ink">{SERVER_TEMPLATES[previewTpl].name}</p><button onClick={() => setPreviewTpl(null)} className="text-ink-dim hover:text-ink"><X size={18} /></button></div>
                  <p className="mb-4 font-body text-sm text-ink-dim">{SERVER_TEMPLATES[previewTpl].description}</p>
                  <div className="space-y-2">{SERVER_TEMPLATES[previewTpl].channels.map((c) => <div key={c.name} className="rounded-lg border border-edge bg-[#111114] px-3 py-2 font-body text-sm text-ink"><span className="text-ink-dim">#</span> {c.name} <span className="ml-2 text-xs text-ink-dim">{c.topic}</span></div>)}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
