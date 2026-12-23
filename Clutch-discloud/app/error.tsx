"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="neon-bg flex h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="neon-grid absolute inset-0" />
      <div className="font-display text-4xl font-black tracking-[0.25em] text-neon-red uppercase">
        Erro na matriz
      </div>
      <p className="max-w-md font-body text-sm text-ink-dim">
        {error.message || "Algo quebrou na inicialização."}
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="btn-neon rounded-xl px-5 py-2.5 font-display text-xs font-bold tracking-widest uppercase"
        >
          Tentar de novo
        </button>
        <button
          onClick={() => (window.location.href = "/auth")}
          className="btn-ghost rounded-xl px-5 py-2.5 font-display text-xs font-bold tracking-widest uppercase"
        >
          Ir para login
        </button>
      </div>
    </main>
  );
}
