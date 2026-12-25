"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { getToken } from "@/lib/api";
import type { Status } from "@/lib/types";

/**
 * Presença automática:
 * - app aberto e focado => online
 * - app aberto mas sem foco (mudou de janela/página) => ocupado
 * - app em segundo plano (aba oculta) => ausente
 * - fechou site => offline
 * Respeita settings.presenceMode === "manual".
 */
export function usePresence() {
  const pathname = usePathname();
  const sessionId = useStore((s) => s.sessionId);
  const settings = useStore((s) => s.settings);
  const updateProfile = useStore((s) => s.updateProfile);
  const last = useRef<Status | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    if (settings.presenceMode === "manual") return;

    const apply = (status: Status) => {
      if (last.current === status) return;
      last.current = status;
      const me = useStore.getState().users.find((u) => u.id === useStore.getState().sessionId);
      if (!me || me.status === status) return;
      updateProfile({ status });
    };

    const compute = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return "idle" as const;
      if (typeof document !== "undefined" && !document.hasFocus()) return "dnd" as const;
      return "online" as const;
    };

    const sync = () => apply(compute());
    const onVisible = () => sync();
    const onBlur = () => apply(document.visibilityState === "hidden" ? "idle" : "dnd");
    const onFocus = () => apply("online");
    const onOffline = () => {
      // best effort: marcar offline ao fechar
      try {
        const token = getToken();
        if (!token) return;
        const body = JSON.stringify({ name: "updateProfile", args: [{ status: "offline" }] });
        void fetch("/api/action", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body,
          keepalive: true,
        }).catch(() => {});
      } catch {}
    };

    // estado inicial
    sync();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pagehide", onOffline);
    window.addEventListener("beforeunload", onOffline);
    // "mudou de página" dentro do app
    // pathname change dispara effect; aqui marcamos ocupado brevemente? não: melhor tratar navegação como atividade.
    // mas o usuário pediu "mudou de pagina ocupado" — ao navegar, setamos dnd momentaneamente no sync abaixo.

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onOffline);
      window.removeEventListener("beforeunload", onOffline);
    };
  }, [sessionId, settings.presenceMode, updateProfile]);

  // mudança de rota/página dentro do app => ocupado por 1.5s e depois recalcula
  useEffect(() => {
    if (!sessionId || settings.presenceMode === "manual") return;
    const me = useStore.getState().users.find((u) => u.id === sessionId);
    if (!me) return;
    if (document.visibilityState === "hidden") return;
    const prev = last.current;
    last.current = "dnd";
    updateProfile({ status: "dnd" });
    const t = setTimeout(() => {
      const next = document.visibilityState === "hidden" ? "idle" : (document.hasFocus() ? "online" : "dnd");
      last.current = next;
      updateProfile({ status: next });
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}
