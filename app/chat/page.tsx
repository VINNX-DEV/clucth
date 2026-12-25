"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useHydratedGate } from "@/lib/useHydratedGate";
import { getToken } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import ChatApp from "@/components/ChatApp";
import Bg3D from "@/components/Bg3D";
import MatrixRain from "@/components/MatrixRain";

export default function ChatPage() {
  const router = useRouter();
  const ready = useHydratedGate();
  const sessionId = useStore((s) => s.sessionId);

  useEffect(() => {
    if (!ready || sessionId) return;
    let cancelled = false;
    (async () => {
      // Se ainda existe token válido, tenta restaurar a sessão antes de expulsar.
      if (getToken()) {
        await refreshFromServer();
        if (cancelled) return;
        if (useStore.getState().sessionId) return;
        // falha de rede/offline: mantém token e não derruba a sessão
        if (getToken()) return;
      }
      if (!cancelled) router.replace("/auth");
    })();
    return () => { cancelled = true; };
  }, [ready, sessionId, router]);

  if (!ready || !sessionId) {
    return (
      <main className="neon-bg relative flex h-screen items-center justify-center">
        <Bg3D cube={false} />
        <MatrixRain opacity={0.08} />
        <div className="glass animate-panel-in relative rounded-xl px-8 py-5 text-center">
          <div className="animate-pulse-glow font-mono text-sm tracking-[0.3em] text-ink uppercase">
            inicializando sessão…
          </div>
          <div className="mt-2 font-mono text-[10px] text-ink-dim">
            <span className="text-ink">$</span> loading://clutch
          </div>
        </div>
      </main>
    );
  }

  return <ChatApp />;
}
