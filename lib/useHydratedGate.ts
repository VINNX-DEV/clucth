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

    const force = () => {
      const st = useStore.getState();
      if (!st.hydrated) st.setHydrated();
    };

    // fallback 1: imediato
    force();
    // fallback 2: se algo atrasou a reidratação
    const t = setTimeout(force, 1500);
    return () => clearTimeout(t);
  }, []);

  return mounted && hydrated;
}
