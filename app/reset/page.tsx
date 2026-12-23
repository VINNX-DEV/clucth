"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { useHydratedGate } from "@/lib/useHydratedGate";
import Bg3D from "@/components/Bg3D";
import MatrixRain from "@/components/MatrixRain";
import Logo from "@/components/Logo";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const ready = useHydratedGate();

  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (pw !== pw2) {
      setError("As senhas não coincidem");
      return;
    }
    try {
      const res = await api.action("resetPassword", [token, pw]);
      if (!res.ok) {
        setError(res.error ?? "Link inválido ou expirado");
        return;
      }
      setDone(true);
      setTimeout(() => router.replace("/auth"), 2000);
    } catch {
      setError("Erro de conexão com o servidor");
    }
  };

  if (!ready) {
    return <div className="animate-pulse-glow font-body text-sm text-ink-dim">verificando token…</div>;
  }

  if (done) {
    return (
      <div className="text-center">
        <div className="font-display text-2xl font-black tracking-widest text-neon-lime uppercase">Senha redefinida!</div>
        <p className="mt-2 font-body text-sm text-ink-dim">Redirecionando para o login…</p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="text-center">
        <div className="font-display text-xl font-black tracking-widest text-neon-red uppercase">Token ausente</div>
        <p className="mt-2 font-body text-sm text-ink-dim">
          Use o link completo enviado para o seu e-mail.
        </p>
        <button onClick={() => router.replace("/auth")} className="btn-neon mt-4 rounded-xl px-6 py-2.5 font-display text-xs font-bold tracking-widest uppercase">
          Voltar ao login
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-4">
      <div>
        <label className="mb-1 block font-body text-xs font-semibold tracking-widest text-ink-dim uppercase">
          Nova senha
        </label>
        <input
          type="password"
          autoFocus
          className="neon-input w-full rounded-lg px-4 py-3 font-body text-lg text-ink"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          required
          minLength={4}
        />
      </div>
      <div>
        <label className="mb-1 block font-body text-xs font-semibold tracking-widest text-ink-dim uppercase">
          Confirmar senha
        </label>
        <input
          type="password"
          className="neon-input w-full rounded-lg px-4 py-3 font-body text-lg text-ink"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          required
          minLength={4}
        />
      </div>
      {error && (
        <div className="rounded-lg border border-neon-red/50 bg-neon-red/10 px-4 py-2 font-body text-sm text-neon-red">
          {error}
        </div>
      )}
      <button type="submit" className="btn-neon w-full rounded-xl py-3 font-display text-sm font-bold tracking-[0.25em] uppercase">
        Redefinir senha
      </button>
      <button
        type="button"
        onClick={() => router.replace("/auth")}
        className="btn-ghost flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-[10px] font-bold tracking-widest uppercase"
      >
        ← Voltar para o login
      </button>
    </form>
  );
}

export default function ResetPage() {
  return (
    <main className="neon-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <Bg3D />
      <MatrixRain opacity={0.1} />
      <div className="scanlines absolute inset-0" />
      <div className="glass relative w-full max-w-md rounded-2xl p-8">
        <div className="mb-4 flex justify-center"><Logo size={48} /></div>
        <div className="mb-6 text-center font-display text-2xl font-black tracking-[0.2em] text-ink">
          RECUPERAR <span className="text-ink-dim">//</span> SENHA
        </div>
        <Suspense fallback={<div className="text-center font-body text-sm text-ink-dim">carregando…</div>}>
          <div className="flex flex-col items-center">
            <ResetForm />
          </div>
        </Suspense>
      </div>
    </main>
  );
}
