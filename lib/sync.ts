"use client";

/**
 * Sync engine — espelha a store local com a API própria (/api).
 * - ações de domínio: executam local (otimista) e replicam no servidor
 * - polling a cada 4s traz o estado autoritativo do servidor
 * - auth (login/register/reset) é feita via lib/api direto nas páginas
 */

import { api, getToken, setToken } from "./api";
import { useStore, type State } from "./store";

const DATA_KEYS = [
  "users", "servers", "channels", "dms", "messages",
  "friends", "friendRequests", "blockedIds", "customEmojis",
  "settings", "mutedIds", "pendingResets", "notifications", "unread",
] as const;

// ações que NÃO são replicadas (auth/sessão tratadas via api.ts)
const SKIP_ACTIONS = new Set([
  "register", "login", "logout", "requestPasswordReset", "resetPassword",
  "setHydrated", "coreCreator",
]);

let started = false;
let wrapped = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let inflight = false;

/** puxa o estado do servidor e mescla na store local (preserva sessionId/hydrated) */
export async function refreshFromServer(): Promise<boolean> {
  if (!getToken()) return false;
  if (inflight) return false;
  inflight = true;
  try {
    let data = await api.state();
    // token válido mas conta sumiu do servidor (wipe de dados em deploy) -> restaura do estado local
    if (data.me === null) {
      const local = useStore.getState();
      const localUser = local.users.find((u) => u.id === local.sessionId);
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
      useStore.setState({ sessionId: null });
      return false;
    }
    const patch: Record<string, any> = {};
    for (const k of DATA_KEYS) if (data[k] !== undefined) patch[k] = data[k];
    // restaura sessão quando o token é válido mas o sessionId local foi perdido
    // (ex.: reload com "lembrar de mim" desligado, ou persist incompleto)
    if (data.me?.id && !useStore.getState().sessionId) {
      patch.sessionId = data.me.id;
    }
    useStore.setState(patch);
    return true;
  } catch (e: any) {
    // token expirado/inválido -> derruba a sessão local
    if (e?.message === "não autenticado") {
      setToken(null);
      useStore.setState({ sessionId: null });
    }
    return false; // servidor offline -> modo local
  } finally {
    inflight = false;
  }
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
