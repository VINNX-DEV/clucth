"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { api, setToken } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import { listAccounts, removeAccount, type SavedAccount } from "@/lib/accounts";
import { Avatar } from "./Avatar";
import { Modal } from "./Modals";
import { Check, Plus, Trash2, Users } from "lucide-react";

/** Segurar 2s no avatar abre o seletor de contas */
export function useHoldPress(onHold: () => void, ms = 2000) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const start = () => {
    fired.current = false;
    timer.current = setTimeout(() => { fired.current = true; onHold(); }, ms);
  };
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  // clique normal depois de um hold não deve disparar o onClick do botão
  const wasHold = () => fired.current;
  return {
    holdProps: {
      onPointerDown: start,
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
    wasHold,
  };
}

export function AccountSwitcher({
  open,
  onClose,
  onAddAccount,
}: {
  open: boolean;
  onClose: () => void;
  onAddAccount: () => void;
}) {
  const sessionId = useStore((s) => s.sessionId);
  const users = useStore((s) => s.users);
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setAccounts(listAccounts());
  }, [open]);

  if (!open) return null;

  const switchTo = async (acc: SavedAccount) => {
    if (acc.id === sessionId || busy) return;
    setBusy(true);
    try {
      setToken(acc.token);
      const data = await api.state().catch(() => null);
      if (data?.me?.id) {
        useStore.setState({ sessionId: data.me.id });
        await refreshFromServer();
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const forget = (id: string) => {
    removeAccount(id);
    setAccounts(listAccounts());
  };

  return (
    <Modal title="Contas" onClose={onClose}>
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 font-body text-[11px] text-ink-dim">
          <Users size={12} /> Contas salvas neste dispositivo
        </p>
        {accounts.length === 0 && (
          <p className="rounded-lg border border-edge/60 bg-abyss/40 px-3 py-3 text-center font-body text-xs text-ink-dim">
            nenhuma conta salva ainda
          </p>
        )}
        {accounts.map((acc) => {
          const u = users.find((x) => x.id === acc.id);
          const current = acc.id === sessionId;
          return (
            <div
              key={acc.id}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                current ? "border-neon-cyan/50 bg-neon-cyan/10" : "border-edge bg-abyss/50 hover:border-neon-cyan/30"
              }`}
            >
              <button
                onClick={() => void switchTo(acc)}
                disabled={busy}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <Avatar user={u ?? { id: acc.id, displayName: acc.displayName, avatar: acc.avatar } as any} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-body text-sm font-semibold text-ink">
                    {u?.displayName ?? acc.displayName}
                  </span>
                  <span className="block truncate font-body text-[10px] text-ink-dim">@{acc.username}</span>
                </span>
                {current && <Check size={15} className="shrink-0 text-neon-cyan" />}
              </button>
              {!current && (
                <button
                  onClick={() => forget(acc.id)}
                  title="Esquecer conta"
                  className="rounded p-1.5 text-ink-dim transition-colors hover:bg-neon-red/10 hover:text-neon-red"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          );
        })}
        <button
          onClick={onAddAccount}
          className="btn-ghost flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-[10px] font-bold tracking-widest uppercase"
        >
          <Plus size={13} /> Adicionar conta
        </button>
      </div>
    </Modal>
  );
}
