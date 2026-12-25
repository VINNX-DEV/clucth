"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useHydratedGate } from "@/lib/useHydratedGate";
import { getToken } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import Logo from "@/components/Logo";
import Bg3D from "@/components/Bg3D";
import MatrixRain from "@/components/MatrixRain";

export default function Home() {
  const router = useRouter();
  const ready = useHydratedGate();
  const sessionId = useStore((s) => s.sessionId);

  useEffect(() => {
    if (!ready) return;
    if (sessionId) { router.replace("/chat"); return; }
    let cancelled = false;
    (async () => {
      if (getToken()) {
        await refreshFromServer();
        if (cancelled) return;
        if (useStore.getState().sessionId) { router.replace("/chat"); return; }
        // falha de rede/offline: mantém token e não derruba a sessão
        if (getToken()) return;
      }
      if (!cancelled) router.replace("/auth");
    })();
    return () => { cancelled = true; };
  }, [ready, sessionId, router]);

  return (
    <main className="neon-bg relative flex h-screen items-center justify-center overflow-hidden">
      <Bg3D />
      <MatrixRain opacity={0.12} />
      <div className="scanlines absolute inset-0" />
      <div className="relative flex flex-col items-center gap-6 text-center">
        <div className="glitch relative" data-text="CLUTCH">
          <div className="flex items-center gap-3">
            <Logo size={64} />
            <div className="text-left">
              <div className="font-display text-4xl font-black tracking-[0.3em] text-ink">
                CLUT<span className="text-ink-dim">CH</span>
              </div>
              <div className="mt-1 font-mono text-[10px] tracking-[0.4em] text-ink-dim uppercase">
                v3.0 <span className="caret" />
              </div>
            </div>
          </div>
        </div>
        <div className="animate-pulse-glow font-mono text-xs tracking-[0.5em] text-ink-dim uppercase">
          [ iniciando interface ]
        </div>
        <Link
          href="/auth"
          className="btn-ghost mt-2 rounded-lg px-4 py-2 font-display text-[10px] font-bold tracking-[0.25em] uppercase"
        >
          acesso direto →
        </Link>
      </div>
    </main>
  );
}
