"use client";

/**
 * Sync engine — espelha a store local com a API própria (/api).
 * - ações de domínio: executam local (otimista) e replicam no servidor
 * - polling a cada 4s traz o estado autoritativo do servidor
 * - auth (login/register/reset) é feita via lib/api direto nas páginas
 */

import { api, getToken, setToken, getSessionHint, setSessionHint, isRemembered } from "./api";
import { useStore, type State } from "./store";

const DATA_KEYS = [
  "users", "servers", "channels", "dms", "messages",
  "friends", "friendRequests", "blockedIds", "customEmojis",
  "settings", "mutedIds", "pendingResets", "notifications", "unread",
  "botCommands",
] as const;

// ações que NÃO são replicadas (auth/sessão tratadas via api.ts)
const SKIP_ACTIONS = new Set([
  "register", "login", "logout", "requestPasswordReset", "resetPassword",
  "setHydrated", "coreCreator",
]);

let started = false;
let wrapped = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let inflightPromise: Promise<boolean> | null = null;

const waitForHydration = async (ms = 3000) => {
  if (useStore.persist?.hasHydrated() || useStore.getState().hydrated) return;
  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(t); unsub?.(); resolve(); };
    const unsub = useStore.persist?.onFinishHydration(finish);
    const t = setTimeout(finish, ms);
    if (useStore.persist?.hasHydrated() || useStore.getState().hydrated) finish();
  });
};

/** puxa o estado do servidor e mescla na store local (preserva sessionId/hydrated) */
export async function refreshFromServer(): Promise<boolean> {
  if (!getToken()) return false;
  if (inflightPromise) return inflightPromise;
  inflightPromise = (async () => {
    try {
      let data = await api.state();
      // token válido mas conta sumiu do servidor (wipe de dados em deploy) -> restaura do estado local
      if (data.me === null) {
        await waitForHydration();
        const local = useStore.getState();
        const hint = getSessionHint();
        const localUser =
          local.users.find((u) => u.id === local.sessionId) ||
          (hint ? local.users.find((u) => u.id === hint) : undefined);
        if (localUser) {
          try {
            const r = await api.restoreUser(localUser);
            if (r.ok) data = await api.state();
          } catch { /* segue para logout */ }
        }
      }
      // token inválido -> força logout local
      if (data.me === null) {
        setToken(null);
        setSessionHint(null);
        useStore.setState({ sessionId: null });
        return false;
      }
      const patch: Record<string, any> = {};
      for (const k of DATA_KEYS) if (data[k] !== undefined) patch[k] = data[k];
      // restaura sessão quando o token é válido mas o sessionId local foi perdido
      if (data.me?.id && !useStore.getState().sessionId) {
        patch.sessionId = data.me.id;
      }
      useStore.setState(patch);
      const sid = (data.me?.id as string | undefined) ?? useStore.getState().sessionId ?? null;
      if (sid) setSessionHint(sid, isRemembered());
      return true;
    } catch (e: any) {
      // token expirado/inválido -> derruba a sessão local
      if (e?.message === "não autenticado") {
        setToken(null);
        setSessionHint(null);
        useStore.setState({ sessionId: null });
      }
      return false; // servidor offline -> modo local
    } finally {
      inflightPromise = null;
    }
  })();
  return inflightPromise;
}

/** substitui as ações da store por wrappers que replicam no servidor */
function wrapActions() {
  if (wrapped) return;
  wrapped = true;
  const state = useStore.getState() as Record<string, any>;
  for (const key of Object.keys(state)) {
    const fn = state[key];
    if (typeof fn !== "function" || SKIP_ACTIONS.has(key)) continue;
    const orig = fn;
    useStore.setState({
      [key]: (...args: any[]) => {
        const result = orig(...args);
        api.action(key, args).catch(() => {});
        return result;
      },
    } as Partial<State>);
  }
}

async function start() {
  if (started) return;
  started = true;
  wrapActions();
  await refreshFromServer();
  pollTimer = setInterval(() => {
    if (useStore.getState().sessionId) void refreshFromServer();
  }, 4000);
}

/** chamada única no boot do app (cliente) */
export function initSync() {
  if (typeof window === "undefined") return;
  // Tem token? tenta restaurar/confirmar sessão (mesmo que sessionId ainda não tenha reidratado).
  const tryStart = () => {
    if (getToken()) void start();
  };
  tryStart();
  // sessão/token pode chegar depois (login)
  let lastSession = useStore.getState().sessionId;
  useStore.subscribe((s) => {
    if (s.sessionId && s.sessionId !== lastSession && getToken()) void start();
    lastSession = s.sessionId;
  });
}
