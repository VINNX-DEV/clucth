"use client";

import { useState } from "react";
import { useStore, isVipActive } from "@/lib/store";
import { DAILY_COINS, DECORATIONS, LOGIN_STREAK_BONUS, SERVER_TEMPLATES, SHOP_ITEMS, type ShopItem } from "@/lib/shop";
import type { ServerTemplate } from "@/lib/shop";
import { Modal } from "./Modals";
import { Avatar } from "./Avatar";
import { Coins, Crown, Eye, Flame, Gift, Sparkles, Timer, TrendingUp, X, Zap } from "lucide-react";

type Tab = "vip" | "pass" | "fidelidade" | "tpl" | "cosmeticos";

const TABS: { id: Tab; label: string; icon: typeof Crown }[] = [
  { id: "vip", label: "VIP", icon: Crown },
  { id: "pass", label: "Clutch Pass", icon: Zap },
  { id: "fidelidade", label: "Fidelidade", icon: TrendingUp },
  { id: "cosmeticos", label: "Cosméticos", icon: Sparkles },
  { id: "tpl", label: "Templates", icon: Gift },
];

const CHANNEL_ICON: Record<string, string> = {
  text: "#", voice: "🔊", announcement: "📢", stage: "🎙️", forum: "📋",
};

function TemplatePreview({ tpl, onClose }: { tpl: ServerTemplate; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-edge bg-abyss shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-edge/60 px-4 py-3">
          <div>
            <p className="font-display text-sm font-bold tracking-wider text-ink uppercase">{tpl.name}</p>
            <p className="font-body text-[10px] text-ink-dim">{tpl.description}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-dim hover:bg-panel-2 hover:text-ink">
            <X size={16} />
          </button>
        </div>
        <div className="max-h-[55vh] space-y-4 overflow-y-auto p-4">
          <div>
            <p className="mb-1.5 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Cargos</p>
            <div className="space-y-1">
              {tpl.roles.map((r) => (
                <div key={r.name} className="flex items-center gap-2 rounded-lg border border-edge/50 bg-panel/40 px-2.5 py-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: r.color, boxShadow: `0 0 6px ${r.color}` }}
                  />
                  <span className="font-body text-xs font-semibold text-ink">{r.emoji} {r.name}</span>
                  <span className="ml-auto font-body text-[9px] text-ink-dim/60">
                    {r.permissions.includes("administrator") ? "todas as permissões" : `${r.permissions.length} perms`}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Canais</p>
            <div className="space-y-1">
              {tpl.channels.map((c) => (
                <div key={c.name} className="flex items-center gap-2 rounded-lg border border-edge/50 bg-panel/40 px-2.5 py-1.5">
                  <span className="w-4 text-center text-[11px]">{CHANNEL_ICON[c.type]}</span>
                  <span className="font-body text-xs font-semibold text-ink">{c.name}</span>
                  <span className="ml-auto truncate font-body text-[9px] text-ink-dim/60">{c.topic}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StoreModal({ onClose }: { onClose: () => void }) {
  const me = useStore((s) => s.users.find((u) => u.id === s.sessionId));
  const claimDailyCoins = useStore((s) => s.claimDailyCoins);
  const buyItem = useStore((s) => s.buyItem);
  const [msg, setMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("vip");
  const [preview, setPreview] = useState<ServerTemplate | null>(null);

  if (!me) return null;
  const coins = me.coins ?? 0;
  const vip = isVipActive(me);
  const streak = me.loginStreak ?? 0;
  const vipLeft = me.vipCoinsUntil && me.vipCoinsUntil > Date.now()
    ? Math.ceil((me.vipCoinsUntil - Date.now()) / 86400000)
    : 0;
  const canClaim = !me.lastDailyTs || Date.now() - me.lastDailyTs >= 20 * 3600000;

  const act = (fn: () => string | null, ok: string) => {
    const err = fn();
    setMsg(err ?? ok);
  };

  const items = SHOP_ITEMS.filter((i) =>
    tab === "vip" ? i.kind === "vip"
      : tab === "pass" ? i.kind === "pass"
      : tab === "tpl" ? i.kind === "template"
      : false
  );

  const card = (item: ShopItem) => {
    const afford = coins >= item.cost;
    const owned = (item.kind === "decoration" || item.kind === "entrance" || item.kind === "profile" || item.kind === "frame") && (me.decorations ?? []).includes(item.id);
    const equipped =
      (item.kind === "decoration" && ((item.frame && me.frame === item.id) || (item.nameEffect && me.nameEffect === item.id))) ||
      (item.kind === "entrance" && !!item.entranceId && me.entranceEffect === item.entranceId) ||
      (item.kind === "profile" && !!item.profileStyleId && me.profileStyle === item.profileStyleId) ||
      (item.kind === "frame" && !!item.frameId && me.frame === item.frameId);
    const deco = item.kind === "decoration" ? DECORATIONS[item.id] : null;
    return (
      <div
        key={item.id}
        className={`relative flex flex-col overflow-hidden rounded-2xl border p-4 transition-all ${
          equipped
            ? "border-neon-lime/60 bg-neon-lime/5 shadow-[0_0_20px_rgba(74,222,128,0.12)]"
            : "border-edge bg-panel/50 hover:border-neon-cyan/40"
        }`}
      >
        {equipped && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-neon-lime/15 px-2 py-0.5 font-display text-[8px] font-bold tracking-widest text-neon-lime uppercase">
            equipado
          </span>
        )}
        <div className="mb-3 flex items-center gap-3">
          {item.kind === "decoration" && deco ? (
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full text-lg"
              style={{ background: `${deco.glow}22`, boxShadow: `0 0 14px ${deco.glow}44`, border: `2px solid ${deco.glow}` }}
            >
              {item.icon}
            </span>
          ) : (
            <span className="text-2xl">{item.icon}</span>
          )}
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-bold tracking-wider text-ink uppercase">{item.name}</p>
            <span className="flex items-center gap-1 font-display text-[10px] font-bold text-neon-amber">
              <Coins size={10} /> {item.cost}
            </span>
          </div>
        </div>
        <p className="mb-3 flex-1 font-body text-[11px] leading-snug text-ink-dim">{item.desc}</p>
        {item.kind === "decoration" && deco && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-edge/50 bg-abyss/60 px-2.5 py-2">
            <Avatar user={{ ...me, frame: item.frame ? item.id : me.frame, nameEffect: item.nameEffect ? item.id : me.nameEffect }} size={26} />
            <span
              className={`font-body text-[11px] font-semibold ${item.nameEffect ? "name-chroma" : ""}`}
              style={item.nameEffect ? undefined : { color: me.color }}
            >
              {me.displayName}
            </span>
            <span className="ml-auto font-body text-[9px] text-ink-dim/60">prévia</span>
          </div>
        )}
        {item.kind === "frame" && item.frameId && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-edge/50 bg-abyss/60 px-2.5 py-2">
            <Avatar user={{ ...me, frame: item.frameId }} size={30} />
            <span className="font-body text-[11px] font-semibold" style={{ color: me.color }}>{me.displayName}</span>
            <span className="ml-auto font-body text-[9px] text-ink-dim/60">prévia</span>
          </div>
        )}
        {item.kind === "effect" && item.effectId && (
          <div className={`mb-3 flex items-center justify-center rounded-lg border border-edge/50 bg-abyss/60 px-2.5 py-2 fx-${item.effectId}`}>
            <span className="font-body text-[11px] font-semibold text-ink">{me.displayName}</span>
            <span className="ml-2 font-body text-[9px] text-ink-dim/60">prévia</span>
          </div>
        )}
        <div className="mt-auto flex gap-2">
          {item.kind === "template" && (
            <button
              onClick={() => setPreview(SERVER_TEMPLATES[item.templateId!])}
              className="flex items-center gap-1 rounded-lg border border-edge px-2.5 py-2 font-display text-[9px] font-bold tracking-widest text-ink-dim uppercase transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              <Eye size={11} /> Ver
            </button>
          )}
          <button
            onClick={() => act(() => buyItem(item.id), owned ? "Já equipado!" : `"${item.name}" adquirido!`)}
            disabled={!afford}
            className="btn-neon flex-1 rounded-lg py-2 font-display text-[10px] font-bold tracking-widest uppercase disabled:cursor-not-allowed disabled:opacity-40"
          >
            {owned ? "Possuído" : "Comprar"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <Modal title="Loja — Clutch Coins" onClose={onClose} xl>
      <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
        {/* saldo + fidelidade + resgate */}
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-neon-amber/30 bg-gradient-to-br from-neon-amber/10 to-transparent px-4 py-3">
            <Coins size={18} className="text-neon-amber" />
            <div>
              <p className="font-display text-sm font-bold text-neon-amber">{coins}</p>
              <p className="font-body text-[9px] tracking-widest text-ink-dim uppercase">clutch coins</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-neon-orange/30 bg-gradient-to-br from-neon-orange/10 to-transparent px-4 py-3">
            <Flame size={18} className="text-neon-orange" />
            <div>
              <p className="font-display text-sm font-bold text-neon-orange">{streak} {streak === 1 ? "dia" : "dias"}</p>
              <p className="font-body text-[9px] tracking-widest text-ink-dim uppercase">sequência de login</p>
            </div>
          </div>
          <button
            onClick={() => act(claimDailyCoins, "+" + DAILY_COINS + " coins resgatados!")}
            disabled={!canClaim}
            className="flex items-center justify-between rounded-xl border border-neon-lime/40 bg-neon-lime/10 px-4 py-3 transition-all hover:bg-neon-lime/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <div className="flex items-center gap-2">
              <Timer size={16} className="text-neon-lime" />
              <div className="text-left">
                <p className="font-display text-[11px] font-bold tracking-wider text-neon-lime uppercase">Resgatar diário</p>
                <p className="font-body text-[9px] text-ink-dim">+{DAILY_COINS} coins</p>
              </div>
            </div>
            <span className={`font-body text-[9px] font-semibold ${canClaim ? "text-neon-lime" : "text-ink-dim/60"}`}>
              {canClaim ? "pronto" : "cooldown"}
            </span>
          </button>
        </div>

        {vip && (
          <div className="flex items-center gap-2 rounded-xl border border-neon-amber/40 bg-neon-amber/10 px-4 py-2.5">
            <Crown size={15} className="fill-neon-amber text-neon-amber" />
            <p className="font-body text-xs font-semibold text-neon-amber">
              VIP ativo{vipLeft > 0 ? ` — ${vipLeft} dia(s) restantes` : ""}
            </p>
            <Zap size={12} className="ml-auto text-neon-amber" />
          </div>
        )}

        {/* abas */}
        <div className="flex gap-1 rounded-xl border border-edge/60 bg-abyss/60 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                tab === t.id ? "bg-neon-cyan/15 text-neon-cyan shadow-[inset_0_0_0_1px_rgba(34,211,238,0.3)]" : "text-ink-dim hover:text-ink"
              }`}
            >
              <t.icon size={12} /> {t.label}
            </button>
          ))}
        </div>

        {msg && (
          <p className={`rounded-lg border px-3 py-2 font-body text-xs ${msg.includes("!") || msg.includes("resgatados") || msg.includes("Possuído") ? "border-neon-lime/40 bg-neon-lime/10 text-neon-lime" : "border-neon-red/40 bg-neon-red/10 text-neon-red"}`}>
            {msg}
          </p>
        )}

        {tab === "cosmeticos" ? (
          <div className="space-y-3">
            <div className="rounded-2xl border border-neon-cyan/25 bg-gradient-to-br from-neon-cyan/10 via-transparent to-neon-purple/10 p-5">
              <p className="font-display text-sm font-bold tracking-widest text-ink uppercase">Cosméticos (nova geração)</p>
              <p className="mt-2 font-body text-sm text-ink-dim">Os efeitos antigos codados foram removidos. A próxima loja vai usar assets PNG/VFX de verdade (decorações de avatar, efeitos de perfil, molduras e nameplates) no estilo das referências.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { name: "Decoração de Avatar", desc: "PNG/GIF animado sobre o avatar (asset)." },
                  { name: "Efeito de Perfil", desc: "VFX/asset visual no perfil (sem CSS fake)." },
                  { name: "Moldura / Nameplate", desc: "Molduras e placas com assets prontos." },
                ].map((c) => (
                  <div key={c.name} className="rounded-2xl border border-edge bg-panel/50 p-4">
                    <div className="mb-3 h-24 rounded-xl border border-edge/70 bg-black/30" />
                    <p className="font-display text-xs font-bold tracking-wider text-ink uppercase">{c.name}</p>
                    <p className="mt-1 font-body text-[11px] text-ink-dim">{c.desc}</p>
                    <p className="mt-3 font-body text-[10px] font-bold tracking-widest text-neon-amber uppercase">Em breve</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : tab === "fidelidade" ? (
          <div className="space-y-3">
            <div className="rounded-2xl border border-neon-amber/30 bg-gradient-to-br from-neon-amber/10 via-transparent to-neon-orange/10 p-5 text-center">
              <Flame size={28} className="mx-auto mb-2 text-neon-orange" />
              <p className="font-display text-2xl font-black text-neon-amber">{streak} {streak === 1 ? "dia" : "dias"}</p>
              <p className="font-body text-[11px] tracking-widest text-ink-dim uppercase">sequência de login</p>
              <p className="mt-2 font-body text-xs text-ink-dim">{LOGIN_STREAK_BONUS}</p>
              <button
                onClick={() => act(claimDailyCoins, "+" + DAILY_COINS + " coins resgatados!")}
                disabled={!canClaim}
                className="btn-neon mt-4 rounded-xl px-6 py-2.5 font-display text-[11px] font-bold tracking-widest uppercase disabled:cursor-not-allowed disabled:opacity-40"
              >
                {canClaim ? `Resgatar +${DAILY_COINS} coins` : "Já resgatado hoje"}
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {[1, 3, 7, 14, 30].map((d) => (
                <div key={d} className={`rounded-xl border px-3 py-2 text-center ${streak >= d ? "border-neon-lime/50 bg-neon-lime/10" : "border-edge bg-abyss/40"}`}>
                  <p className="font-display text-sm font-bold text-ink">{d} {d === 1 ? "dia" : "dias"}</p>
                  <p className="font-body text-[10px] text-ink-dim">+{Math.min(300, 50 + 25 * d)} coins</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(card)}
          </div>
        )}

        {tab === "vip" && (
          <div className="flex items-start gap-2 rounded-xl border border-neon-cyan/20 bg-neon-cyan/5 px-3.5 py-2.5">
            <TrendingUp size={13} className="mt-0.5 shrink-0 text-neon-cyan" />
            <p className="font-body text-[10px] leading-relaxed text-ink-dim">
              {LOGIN_STREAK_BONUS}. VIP comprado acumula com VIP de admin e libera até 2 servidores impulsionados.
            </p>
          </div>
        )}
      </div>

      {preview && <TemplatePreview tpl={preview} onClose={() => setPreview(null)} />}
    </Modal>
  );
}
