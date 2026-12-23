"use client";

import { useState } from "react";
import { useStore, isVipActive } from "@/lib/store";
import { AccountSwitcher, useHoldPress } from "./AccountMenu";
import { Coins, Crown, LogOut, Settings, ShieldCheck, User, Zap } from "lucide-react";
import { Avatar } from "./Avatar";

/** Painel do usuário — fixado no rodapé esquerdo (estilo Discord) */
export default function UserBar({
  onOpenProfile,
  onOpenSettings,
  onLogout,
  onOpenOwner,
  onOpenDev,
  onOpenStore,
}: {
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  onOpenOwner?: () => void;
  onOpenDev?: () => void;
  onOpenStore?: () => void;
}) {
  const sessionId = useStore((s) => s.sessionId);
  const me = useStore((s) => s.users.find((u) => u.id === sessionId));
  const [acctOpen, setAcctOpen] = useState(false);
  const { holdProps, wasHold } = useHoldPress(() => setAcctOpen(true));
  if (!me) return null;

  return (
    <div className="flex items-center gap-2.5 border-t border-edge/60 bg-abyss/60 px-3 py-2.5 backdrop-blur">
      <button
        onClick={() => { if (!wasHold()) onOpenProfile(); }}
        {...holdProps}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1 py-1 text-left transition-colors hover:bg-panel-2/70"
        title="Ver perfil (segure 2s para contas)"
      >
        <Avatar user={me} size={34} />
        <div className="min-w-0 leading-tight">
          <p className="flex items-center gap-1 truncate font-body text-sm font-semibold" style={{ color: me.color }}>
            {me.displayName}
            {isVipActive(me) && <Zap size={10} className="fill-neon-amber text-neon-amber" />}
          </p>
          <p className="truncate font-body text-[10px] text-ink-dim/70">
            {me.customStatus || `@${me.username}`}
          </p>
        </div>
      </button>
      {onOpenStore && (
        <button
          onClick={onOpenStore}
          title="Loja — Clutch Coins"
          className="flex shrink-0 items-center gap-1 rounded-lg border border-neon-amber/30 bg-neon-amber/10 px-2 py-1.5 font-display text-[10px] font-bold text-neon-amber transition-colors hover:bg-neon-amber/20"
        >
          <Coins size={12} /> {(me.coins ?? 0).toLocaleString("pt-BR")}
        </button>
      )}
      <div className="flex shrink-0 gap-0.5">
        {me.isOwner && onOpenOwner && (
          <button
            onClick={onOpenOwner}
            title="Painel Owner"
            className="rounded-lg p-1.5 text-neon-amber transition-colors hover:bg-neon-amber/10"
          >
            <Crown size={15} className="fill-neon-amber/30" />
          </button>
        )}
        {me.isDev && onOpenDev && (
          <button
            onClick={onOpenDev}
            title="Painel Developer"
            className="rounded-lg p-1.5 text-neon-cyan transition-colors hover:bg-neon-cyan/10"
          >
            <ShieldCheck size={15} />
          </button>
        )}
        <button
          onClick={onOpenProfile}
          title="Perfil"
          className="rounded-lg p-1.5 text-ink-dim transition-colors hover:bg-panel-2 hover:text-neon-cyan"
        >
          <User size={15} />
        </button>
        <button
          onClick={onOpenSettings}
          title="Configurações"
          className="rounded-lg p-1.5 text-ink-dim transition-colors hover:bg-panel-2 hover:text-neon-cyan"
        >
          <Settings size={15} />
        </button>
        <button
          onClick={onLogout}
          title="Sair"
          className="rounded-lg p-1.5 text-ink-dim transition-colors hover:bg-neon-red/10 hover:text-neon-red"
        >
          <LogOut size={15} />
        </button>
      </div>
      <AccountSwitcher open={acctOpen} onClose={() => setAcctOpen(false)} onAddAccount={onLogout} />
    </div>
  );
}
