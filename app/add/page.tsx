"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";

export default function AddFriendPage() {
  return (
    <Suspense fallback={
      <main className="neon-bg flex h-screen items-center justify-center">
        <div className="animate-pulse-glow font-mono text-xs tracking-[0.3em] text-ink-dim uppercase">carregando…</div>
      </main>
    }>
      <AddFriendInner />
    </Suspense>
  );
}

function AddFriendInner() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const u = params.get("u");
    const t = params.get("t");
    if (u) {
      sessionStorage.setItem("cc-pending-friend", t ? `${u}#${t}` : u);
    }
    // o modal de adicionar amigo abre sozinho na tela de conversas
    const timer = setTimeout(() => router.replace("/chat"), 600);
    return () => clearTimeout(timer);
  }, [params, router]);

  return (
    <main className="neon-bg relative flex h-screen flex-col items-center justify-center gap-4">
      <Logo size={48} />
      <p className="animate-pulse-glow font-mono text-xs tracking-[0.3em] text-ink-dim uppercase">
        abrindo convite de amigo…
      </p>
    </main>
  );
}
