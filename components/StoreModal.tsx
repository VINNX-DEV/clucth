"use client";

import { useState } from "react";
import { useStore, isVipActive } from "@/lib/store";
import { DAILY_COINS, SHOP_ITEMS } from "@/lib/shop";
import { Modal } from "./Modals";
import { Coins, Crown, Gift, ShoppingBag, Timer } from "lucide-react";

export default function StoreModal({ onClose }: { onClose: () => void }) {
  const me = useStore((s) => s.users.find((u) => u.id === s.sessionId));
  const claimDailyCoins = useStore((s) => s.claimDailyCoins);
  const buyItem = useStore((s) => s.buyItem);
  const [msg, setMsg] = useState<string | null>(null);

  if (!me) return null;
  const coins = me.coins ?? 0;
  const vip = isVipActive(me);
  const vipLeft = me.vipCoinsUntil && me.vipCoinsUntil > Date.now()
    ? Math.ceil((me.vipCoinsUntil - Date.now()) / 86400000)
    : 0;
  const canClaim = !me.lastDailyTs || Date.now() - me.lastDailyTs >= 20 * 3600000;

  const act = (fn: () => string | null, ok: string) => {
    const err = fn();
    setMsg(err ?? ok);
  };

  return (
    <Modal title="Loja — Clutch Coins" onClose={onClose} xl>
      <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
        {/* saldo + resgate diário */}
        <div className="flex items-center justify-between rounded-xl border border-neon-amber/30 bg-neon-amber/5 px-4 py-3">
          <div className="flex items-center gap-2">
            <Coins size={18} className="text-neon-amber" />
            <div>
              <p className="font-display text-sm font-bold text-neon-amber">{coins} coins</p>
              <p className="font-body text-[10px] text-ink-dim">saldo atual</p>
            </div>
          </div>
          <button
            onClick={() => act(claimDailyCoins, "+" + DAILY_COINS + " coins resgatados!")}
            disabled={!canClaim}
            className="flex items-center gap-1.5 rounded-lg border border-neon-lime/40 bg-neon-lime/10 px-3 py-1.5 font-display text-[10px] font-bold tracking-widest text-neon-lime uppercase transition-all hover:bg-neon-lime/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Timer size={12} /> {canClaim ? `Resgatar +${DAILY_COINS}` : "Aguarde o cooldown"}
          </button>
        </div>

        {vip && (
          <div className="flex items-center gap-2 rounded-xl border border-neon-amber/40 bg-neon-amber/10 px-4 py-2.5">
            <Crown size={15} className="fill-neon-amber text-neon-amber" />
            <p className="font-body text-xs font-semibold text-neon-amber">
              VIP ativo{vipLeft > 0 ? ` — ${vipLeft} dia(s) restantes` : ""}
            </p>
          </div>
        )}

        {msg && (
          <p className={`rounded-lg border px-3 py-2 font-body text-xs ${msg.includes("!") || msg.includes("resgatados") ? "border-neon-lime/40 bg-neon-lime/10 text-neon-lime" : "border-neon-red/40 bg-neon-red/10 text-neon-red"}`}>
            {msg}
          </p>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2">
          {SHOP_ITEMS.map((item) => {
            const afford = coins >= item.cost;
            return (
              <div
                key={item.id}
                className="flex flex-col rounded-xl border border-edge bg-abyss/50 p-3.5 transition-colors hover:border-neon-cyan/40"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-2xl">{item.icon}</span>
                  <span className="flex items-center gap-1 rounded-full bg-neon-amber/10 px-2 py-0.5 font-display text-[10px] font-bold text-neon-amber">
                    <Coins size={10} /> {item.cost}
                  </span>
                </div>
                <p className="font-display text-xs font-bold tracking-wider text-ink uppercase">{item.name}</p>
                <p className="mt-1 flex-1 font-body text-[11px] leading-snug text-ink-dim">{item.desc}</p>
                <button
                  onClick={() => act(() => buyItem(item.id), `"${item.name}" adquirido!`)}
                  disabled={!afford}
                  className="btn-neon mt-3 rounded-lg py-2 font-display text-[10px] font-bold tracking-widest uppercase disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {item.kind === "template" ? <Gift size={11} className="mr-1 inline" /> : <ShoppingBag size={11} className="mr-1 inline" />}
                  Comprar
                </button>
              </div>
            );
          })}
        </div>

        <p className="font-body text-[10px] leading-relaxed text-ink-dim/60">
          Clutch Coins são coletadas diariamente e gastas na loja. VIP comprado com coins dura o período pago
          e permite até 2 impulsos de servidor.
        </p>
      </div>
    </Modal>
  );
}
