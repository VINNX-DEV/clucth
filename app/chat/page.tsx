"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useHydratedGate } from "@/lib/useHydratedGate";
import ChatApp from "@/components/ChatApp";
import LayoutPicker from "@/components/LayoutPicker";
import Bg3D from "@/components/Bg3D";
import MatrixRain from "@/components/MatrixRain";

export default function ChatPage() {
  const router = useRouter();
  const ready = useHydratedGate();
  const sessionId = useStore((s) => s.sessionId);
  const layout = useStore((s) => s.settings.layout);

  useEffect(() => {
    if (ready && !sessionId) router.replace("/auth");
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

  // primeira vez: escolhe o layout antes de entrar no chat
  if (!layout) return <LayoutPicker />;

  return <ChatApp />;
}
