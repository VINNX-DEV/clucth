"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { getToken, getSessionHint } from "@/lib/api";

/**
 * Retorna true somente no cliente, depois que a store zustand
 * terminou de reidratar do localStorage (e o seed rodou).
 * Também restaura sessionId por hint quando o token ainda existe
 * (ex.: persist grande estourou cota e perdeu o sessionId).
 */
export function useHydratedGate() {
  const hydrated = useStore((s) => s.hydrated);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const st = useStore.getState();

    const restoreHint = () => {
      const cur = useStore.getState();
      if (cur.sessionId || !getToken()) return;
      const hint = getSessionHint();
      if (hint) useStore.setState({ sessionId: hint });
    };

    // Se já hidratou (caso comum em navegação interna), libera na hora.
    if (useStore.persist?.hasHydrated()) {
      restoreHint();
      if (!st.hydrated) useStore.getState().setHydrated();
      return;
    }

    // Aguarda a reidratação real do persist (onde o sessionId volta do storage).
    const unsub = useStore.persist?.onFinishHydration(() => {
      restoreHint();
      if (!useStore.getState().hydrated) useStore.getState().setHydrated();
    });

    // Fallback de segurança: só força se o persist travar de verdade.
    const t = setTimeout(() => {
      restoreHint();
      if (!useStore.getState().hydrated) useStore.getState().setHydrated();
    }, 2000);

    return () => {
      clearTimeout(t);
      unsub?.();
    };
  }, []);

  return mounted && hydrated;
}
