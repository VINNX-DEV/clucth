"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import { useHydratedGate } from "@/lib/useHydratedGate";
import { BANNERS } from "@/lib/banners";
import Bg3D from "@/components/Bg3D";
import MatrixRain from "@/components/MatrixRain";
import Logo from "@/components/Logo";
import { Users } from "lucide-react";

export default function InvitePage() {
  return (
    <Suspense fallback={
      <main className="neon-bg flex h-screen items-center justify-center">
        <div className="animate-pulse-glow font-mono text-xs tracking-[0.3em] text-ink-dim uppercase">carregando…</div>
      </main>
    }>
      <InviteInner />
    </Suspense>
  );
}

function InviteInner() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const ready = useHydratedGate();
  const servers = useStore((s) => s.servers);
  const users = useStore((s) => s.users);
  const sessionId = useStore((s) => s.sessionId);
  const joinByCode = useStore((s) => s.joinByCode);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<Awaited<ReturnType<typeof api.inviteInfo>> | null>(null);
  const [infoLoaded, setInfoLoaded] = useState(false);

  const normalized = (code ?? "").toUpperCase();
  const storeServer = servers.find((s) => s.invites.some((i) => i.code === normalized)) ?? null;
  const server = storeServer;
  const infoServer = info?.server ?? null;

  // dados públicos do convite via API (funciona deslogado)
  useEffect(() => {
    let alive = true;
    api.inviteInfo(normalized)
      .then((d) => { if (alive) setInfo(d); })
      .catch(() => { if (alive) setInfo(null); })
      .finally(() => { if (alive) setInfoLoaded(true); });
    return () => { alive = false; };
  }, [normalized]);

  useEffect(() => {
    if (ready && !sessionId) {
      // links de convite só abrem após login
      sessionStorage.setItem("cc-pending-invite", normalized);
      router.replace("/auth");
      return;
    }
    if (ready && sessionId && server) {
      // já membro? vai direto pro chat
      if (server.memberIds.includes(sessionId)) router.replace("/chat");
    }
  }, [ready, sessionId, server, router, normalized]);

  const join = async () => {
    if (!infoServer && !server) return;
    if (!sessionId) {
      sessionStorage.setItem("cc-pending-invite", normalized);
      router.push("/auth");
      return;
    }
    // store local já tem o servidor (sync) -> ação otimista
    if (server) {
      const err = joinByCode(normalized);
      if (err) {
        setError(err);
        return;
      }
      router.replace("/chat");
      return;
    }
    // store ainda não sincronizou -> vai direto na API
    try {
      const r = await api.action("joinByCode", [normalized]);
      if (!r.ok) {
        setError(r.error ?? "não foi possível entrar");
        return;
      }
      await refreshFromServer();
      router.replace("/chat");
    } catch {
      setError("servidor indisponível — tente novamente");
    }
  };

  const display = server ?? (infoServer ? { name: infoServer.name, description: infoServer.description, banner: infoServer.banner, logo: infoServer.logo } : null);
  const memberCount = server?.memberIds.length ?? infoServer?.memberCount ?? 0;
  const onlineCount = server ? server.memberIds.filter((id) => users.find((u) => u.id === id)?.status !== "offline").length : infoServer?.onlineCount ?? 0;

  if (!ready) {
    return (
      <main className="neon-bg relative flex h-screen items-center justify-center">
        <Bg3D cube={false} />
        <div className="animate-pulse-glow font-mono text-xs tracking-[0.3em] text-ink-dim uppercase">carregando convite…</div>
      </main>
    );
  }

  return (
    <main className="neon-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <Bg3D />
      <MatrixRain opacity={0.08} />
      <div className="scanlines absolute inset-0" />

      <div className="glass animate-panel-in relative w-full max-w-md overflow-hidden rounded-2xl">
        {/* banner do servidor */}
        <div
          className="relative h-36"
          style={{ background: display ? (BANNERS[display.banner]?.css ?? BANNERS.void.css) : "linear-gradient(120deg,#000,#1a1a1a)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent to-transparent" />
        </div>

        <div className="relative px-6 pb-7">
          {/* logo */}
          <div className="-mt-10 mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-4 border-panel font-display text-2xl font-black text-ink"
            style={{ background: "linear-gradient(135deg,#262626,#0d0d0d)" }}
          >
            {display?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={display.logo} alt="logo" className="h-full w-full object-cover" />
            ) : display ? (
              display.name.replace(/[^a-zA-ZÀ-ÿ0-9 ]/g, "").charAt(0).toUpperCase() || "#"
            ) : (
              <Logo size={34} />
            )}
          </div>

          {display ? (
            <>
              <h1 className="font-display text-xl font-black tracking-wider text-ink uppercase">{display.name}</h1>
              {display.description && (
                <p className="mt-1 font-body text-sm text-ink-dim">{display.description}</p>
              )}
              <div className="mt-3 flex items-center gap-4 font-body text-xs text-ink-dim">
                <span className="inline-flex items-center gap-1.5">
                  <Users size={13} /> {memberCount} membros
                </span>
                {onlineCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-neon-lime">
                    <span className="h-1.5 w-1.5 rounded-full bg-neon-lime" /> {onlineCount} online
                  </span>
                )}
                <span className="font-mono text-[10px] tracking-widest text-neon-cyan">convite {normalized}</span>
              </div>

              {error && (
                <p className="mt-3 rounded-lg border border-neon-red/40 bg-neon-red/10 px-3 py-2 font-body text-sm text-neon-red">
                  {error}
                </p>
              )}

              <button
                onClick={join}
                className="btn-neon mt-5 w-full rounded-xl py-3 font-display text-sm font-bold tracking-[0.25em] uppercase"
              >
                Entrar no servidor
              </button>
              <p className="mt-3 text-center font-body text-[11px] text-ink-dim/60">
                Ao entrar você concorda com as regras da comunidade
              </p>
            </>
          ) : !infoLoaded ? (
            <div className="py-8 text-center">
              <div className="animate-pulse-glow font-mono text-xs tracking-[0.3em] text-ink-dim uppercase">verificando convite…</div>
            </div>
          ) : (
            <>
              <h1 className="font-display text-xl font-black tracking-wider text-ink uppercase">Convite inválido</h1>
              <p className="mt-1 font-body text-sm text-ink-dim">
                O convite <span className="font-mono text-neon-cyan">{normalized}</span> não existe ou foi revogado.
              </p>
              <button
                onClick={() => router.push("/chat")}
                className="btn-ghost mt-5 w-full rounded-xl py-3 font-display text-sm font-bold tracking-[0.25em] uppercase"
              >
                Ir para o chat
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
