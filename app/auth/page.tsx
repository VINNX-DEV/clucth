"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { api, setToken, setSessionHint } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import Logo from "@/components/Logo";
import Bg3D from "@/components/Bg3D";
import MatrixRain from "@/components/MatrixRain";

type Mode = "login" | "register" | "reset" | "2fa";

export default function AuthPage() {
  const router = useRouter();

  const [booted, setBooted] = useState(false);
  const [bootOut, setBootOut] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setBootOut(true), 3400);
    const t2 = setTimeout(() => setBooted(true), 3800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // link de recuperação de 2FA (?reset2fa=token) — desativa o 2FA da conta
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("reset2fa");
    if (!token) return;
    api.action("resetTwofa", [token]).then((r) => {
      if (r.ok) {
        setError(null);
        window.history.replaceState({}, "", "/auth");
        window.alert("2FA desativado com sucesso. Faça login novamente.");
      } else {
        setError(r.error ?? "Link de recuperação inválido ou expirado");
      }
    }).catch(() => {});
  }, []);

  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);
  const [twofaCode, setTwofaCode] = useState("");
  const [twofaLogin, setTwofaLogin] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [ownerPassword, setOwnerPassword] = useState("");

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setResetLink(null);
  };

  const [exiting, setExiting] = useState(false);
  const [loading, setLoading] = useState(false);

  const finishLogin = (userId: string) => {
    useStore.setState({ sessionId: userId });
    setExiting(true);
    setTimeout(() => router.replace("/chat"), 380);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "reset") {
        const res = await api.action("requestPasswordReset", [email]);
        if (!res.ok) {
          setError(res.error ?? "Falha ao enviar");
          return;
        }
        const link = res.result?.link
          ? res.result.link.startsWith("/")
            ? `${window.location.origin}${res.result.link}`
            : res.result.link
          : `${window.location.origin}/reset?token=demo`;
        setResetLink(link);
        setResetEmail(res.result?.email ?? email);
        return;
      }

      if (mode === "register" && (!email.includes("@") || !email.includes("."))) {
        setError("Informe um e-mail válido (Gmail/Outlook/hotmail)");
        return;
      }

      if (mode === "2fa") {
        // 2FA de login (qualquer usuário com 2FA ativo, ou owner no primeiro acesso)
        if (twofaLogin) {
          const v = await api.action("verifyTwofaCode", [username, twofaCode]);
          if (!v.ok) {
            setError(v.error ?? "Código 2FA inválido");
            setLoading(false);
            return;
          }
          const loginRes: any = await api.login(username, password);
          if (loginRes?.twofa) {
            setError("Código 2FA inválido");
            setLoading(false);
            return;
          }
          try { localStorage.setItem("cc-remember", remember ? "1" : "0"); } catch {}
          setToken(loginRes.token, remember);
          setSessionHint(loginRes.user.id, remember);
          await refreshFromServer();
          finishLogin(loginRes.user.id);
          return;
        }
        const expectedCode = "ENZO00";
        if (twofaCode !== expectedCode) {
          setError("Código 2FA inválido");
          setLoading(false);
          return;
        }
        if (!ownerPassword || ownerPassword.length < 4) {
          setError("Senha muito curta (mín. 4 caracteres)");
          setLoading(false);
          return;
        }
        // Create owner account via action (no auth needed)
        const createRes = await api.action("createOwnerAccount", [ownerPassword]);
        if (!createRes.ok) {
          setError(createRes.error ?? "Falha ao criar conta de dono");
          setLoading(false);
          return;
        }
        // Then log in with the new credentials to get token + session
        const loginRes: any = await api.login("Blackzx", ownerPassword);
        try { localStorage.setItem("cc-remember", remember ? "1" : "0"); } catch {}
        setToken(loginRes.token, remember);
        setSessionHint(loginRes.user.id, remember);
        await refreshFromServer();
        finishLogin(loginRes.user.id);
        return;
      }

      // Check for developer/developer to trigger 2FA (só funciona se não houver owner)
      if (mode === "login" && username === "blackzx" && password === "developer") {
        const s = useStore.getState();
        const alreadyOwner = s.users.some((u: any) => u.isOwner);
        if (alreadyOwner) {
          setError("Credenciais inválidas");
          setLoading(false);
          return;
        }
        setMode("2fa");
        setTwofaCode("");
        setError(null);
        setLoading(false);
        return;
      }

      const res: any =
        mode === "login"
          ? await api.login(username, password)
          : await api.register(username, displayName, password, email);

      // owner sem 2FA confirmado → pede o código antes de emitir token
      if (res?.twofa) {
        setTwofaLogin(true);
        setMode("2fa");
        setTwofaCode("");
        setError(null);
        setLoading(false);
        return;
      }

      try { localStorage.setItem("cc-remember", remember ? "1" : "0"); } catch {}
      setToken(res.token, remember);
      setSessionHint(res.user.id, remember);
      await refreshFromServer();
      finishLogin(res.user.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro de conexão com o servidor");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "neon-input w-full rounded-lg px-4 py-3 font-body text-lg text-ink placeholder:text-ink-dim/40";
  const labelCls =
    "mb-1 block font-mono text-[10px] font-bold tracking-[0.25em] text-ink-dim uppercase";

  if (!booted) {
    return (
      <main className="neon-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4">
        <Bg3D cube={false} />
        <MatrixRain opacity={0.08} />
        <div className="scanlines absolute inset-0" />

        <div className={`relative flex flex-col items-center ${bootOut ? "animate-boot-out" : ""}`}>
          <div className="animate-boot-mark">
            <Logo size={96} />
          </div>
          <div className="mt-6 font-display text-3xl font-black tracking-[0.35em] text-ink">
            {"CLUTCH".split("").map((l, i) => (
              <span key={i} className="boot-letter" style={{ animationDelay: `${500 + i * 80}ms` }}>
                {l}
              </span>
            ))}
          </div>
          <div className="mt-3 font-mono text-[10px] tracking-[0.4em] text-ink-dim uppercase">
            <span className="boot-letter" style={{ animationDelay: "950ms" }}>comunidades de jogo</span>
          </div>
          <div className="mt-8 h-0.5 w-48 overflow-hidden rounded-full bg-edge/60">
            <div className="animate-boot-bar h-full rounded-full bg-gradient-to-r from-transparent via-white/80 to-transparent" />
          </div>
          <div className="mt-3 font-mono text-[9px] tracking-[0.3em] text-ink-dim/60 uppercase">
            inicializando<span className="caret" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="neon-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <Bg3D />
      <MatrixRain opacity={0.1} />
      <div className="scanlines absolute inset-0" />

      <div className={`glass relative w-full max-w-md rounded-2xl p-8 ${exiting ? "animate-panel-out" : "animate-panel-in"}`}>
        {/* logo */}
        <div className="mb-1 flex justify-center">
          <Logo size={56} />
        </div>
        <div className="mb-1 text-center font-display text-2xl font-black tracking-[0.3em] text-ink">
          CLUT<span className="text-ink-dim">CH</span>
        </div>
        <div className="mb-6 text-center font-mono text-[10px] tracking-[0.4em] text-ink-dim uppercase">
          v3.0 <span className="caret" /> acesso restrito
        </div>

        {resetLink ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-ink/20 bg-panel p-4 text-center">
              <div className="font-mono text-lg text-ink">[EMAIL ENVIADO]</div>
              <p className="mt-2 font-body text-sm text-ink">
                Link de recuperação para{" "}
                <span className="font-semibold text-ink">{resetEmail}</span>
              </p>
              <p className="mt-1 font-body text-[11px] text-ink-dim">
                simulação local — com backend chega no Gmail de verdade
              </p>
            </div>
            <div className="rounded-xl border border-edge bg-abyss p-3">
              <p className="mb-1 font-mono text-[10px] font-bold tracking-widest text-ink-dim uppercase">
                link de recuperação
              </p>
              <p className="break-all font-mono text-[11px] text-ink">{resetLink}</p>
              <div className="mt-2 flex gap-2">
                <a href={resetLink} className="btn-neon flex-1 rounded-lg py-2 text-center font-display text-[10px] font-bold tracking-widest uppercase">
                  Abrir link
                </a>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(resetLink).catch(() => {})}
                  className="btn-ghost rounded-lg px-3 font-display text-[10px] font-bold tracking-widest uppercase"
                >
                  Copiar
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setResetLink(null); switchMode("login"); }}
              className="btn-ghost w-full rounded-xl py-2.5 font-display text-[10px] font-bold tracking-widest uppercase"
            >
              Voltar ao login
            </button>
          </div>
        ) : (
          <>
            {/* abas */}
            <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl border border-edge bg-abyss p-1">
              {(
                [
                  { id: "login", label: "Entrar" },
                  { id: "register", label: "Registrar" },
                  { id: "reset", label: "Recuperar" },
                ] as { id: Mode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchMode(m.id)}
                  className={`rounded-lg py-2 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                    mode === m.id ? "btn-neon" : "text-ink-dim hover:text-ink"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="space-y-4">
              {mode === "reset" ? (
                <div>
                  <label className={labelCls}>E-mail cadastrado</label>
                  <input
                    type="email"
                    className={inputCls}
                    placeholder="voce@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              ) : mode === "2fa" ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => { setMode("login"); setTwofaLogin(false); setTwofaCode(""); setError(null); }}
                    className="btn-ghost rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase"
                  >
                    ← Voltar
                  </button>
                  <div className="rounded-xl border border-neon-cyan/30 bg-neon-cyan/5 p-4 text-center">
                    <div className="font-mono text-lg text-neon-cyan">[AUTENTICAÇÃO 2FA]</div>
                    <p className="mt-2 font-body text-sm text-ink">
                      {twofaLogin ? "Digite o código 2FA da sua conta" : "Digite o código de acesso para criar a conta de dono"}
                    </p>
                  </div>
                  <div>
                    <label className={labelCls}>Código</label>
                    <input
                      type="text"
                      className={inputCls}
                      placeholder=""
                      value={twofaCode}
                      onChange={(e) => setTwofaCode(e.target.value.toUpperCase())}
                      required
                      autoFocus
                      maxLength={10}
                    />
                  </div>
                  {!twofaLogin && (
                    <div>
                      <label className={labelCls}>Senha da conta de dono</label>
                      <input
                        type="password"
                        className={inputCls}
                        placeholder="Mínimo 4 caracteres"
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        required
                        minLength={4}
                      />
                    </div>
                  )}
                  {twofaLogin && (
                    <button
                      type="button"
                      onClick={async () => {
                        const mail = window.prompt("Digite o Gmail cadastrado na conta para recuperar o 2FA:");
                        if (!mail) return;
                        const r = await api.action("requestTwofaReset", [mail]);
                        const raw = (r.result as any)?.link;
                        const link = raw && raw.startsWith("/") ? `${window.location.origin}${raw}` : raw;
                        if (link) {
                          setError(null);
                          window.prompt("Link de recuperação (válido por 30 min) — copie e abra:", link);
                        } else {
                          setError("Se o e-mail existir, o link de recuperação foi gerado.");
                        }
                      }}
                      className="btn-ghost w-full rounded-xl py-2 font-display text-[10px] font-bold tracking-widest uppercase"
                    >
                      Recuperar
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label className={labelCls}>
                      {mode === "login" ? "Usuário ou e-mail" : "Usuário"}
                    </label>
                    <input
                      className={inputCls}
                      placeholder={mode === "login" ? "seu_usuario ou email@gmail.com" : "seu_usuario"}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                    />
                  </div>

                  {mode === "register" && (
                    <>
                      <div>
                        <label className={labelCls}>Nome de exibição</label>
                        <input
                          className={inputCls}
                          placeholder="Seu Nome"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>E-mail Gmail *</label>
                        <input
                          type="email"
                          className={inputCls}
                          placeholder="voce@gmail.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className={labelCls}>Senha</label>
                    <div className="relative">
                      <input
                        type={showPw ? "text" : "password"}
                        className={inputCls + " pr-12"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute top-1/2 right-3 -translate-y-1/2 font-body text-[11px] font-bold tracking-widest text-ink-dim uppercase transition-colors hover:text-neon-cyan"
                      >
                        {showPw ? "Ocultar" : "Mostrar"}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRemember((v) => !v)}
                    className="flex w-full items-center justify-between rounded-lg border border-edge bg-abyss/40 px-3 py-2 transition-all hover:border-neon-cyan/30"
                  >
                    <span className="font-body text-xs text-ink-dim">Lembrar de mim</span>
                    <span className={`flex h-4 w-8 items-center rounded-full p-0.5 transition-colors ${remember ? "bg-neon-cyan" : "bg-edge"}`}>
                      <span className={`block h-3 w-3 rounded-full bg-void transition-transform ${remember ? "translate-x-4" : ""}`} />
                    </span>
                  </button>
                </>
              )}

              {error && (
                <div className="rounded-lg border border-neon-red/50 bg-neon-red/10 px-4 py-2 font-body text-sm text-neon-red">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn-neon w-full rounded-xl py-3 font-display text-sm font-bold tracking-[0.25em] uppercase"
              >
                {mode === "login" ? "Conectar" : mode === "register" ? "Criar conta" : mode === "2fa" ? (twofaLogin ? "Verificar" : "Criar conta de dono") : "Enviar link de recuperação"}
              </button>
            </form>
          </>
        )}

      </div>
    </main>
  );
}
