"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

/**
 * Retorna true somente no cliente, depois que a store zustand
 * terminou de reidratar do localStorage (e o seed rodou).
 * Evita mismatch de hidratação SSR/cliente.
 * Inclui fallback por timeout caso a reidratação nunca dispare.
 */
export function useHydratedGate() {
  const hydrated = useStore((s) => s.hydrated);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const st = useStore.getState();

    // Se já hidratou (caso comum em navegação interna), libera na hora.
    if (useStore.persist?.hasHydrated()) {
      if (!st.hydrated) st.setHydrated();
      return;
    }

    // Aguarda a reidratação real do persist (onde o sessionId volta do storage).
    const unsub = useStore.persist?.onFinishHydration(() => {
      if (!useStore.getState().hydrated) useStore.getState().setHydrated();
    });

    // Fallback de segurança: só força se o persist travar de verdade.
    const t = setTimeout(() => {
      if (!useStore.getState().hydrated) useStore.getState().setHydrated();
    }, 2000);

    return () => {
      clearTimeout(t);
      unsub?.();
    };
  }, []);

  return mounted && hydrated;
}
