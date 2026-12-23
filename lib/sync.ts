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
  "settings", "mutedIds", "pendingResets", "voicePresence",
] as const;

// ações que NÃO são replicadas (auth/sessão tratadas via api.ts)
const SKIP_ACTIONS = new Set([
  "register", "login", "logout", "requestPasswordReset", "resetPassword",
  "setHydrated", "coreCreator", "markChannelRead",
]);

let started = false;
let wrapped = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let inflight = false;
let lastActionAt = 0; // última ação local replicada — protege mensagens otimistas do poll

/** puxa o estado do servidor e mescla na store local (preserva sessionId/hydrated) */
export async function refreshFromServer(): Promise<boolean> {
  if (!getToken()) return false;
  if (inflight) return false;
  inflight = true;
  try {
    const data = await api.state();
    // token inválido -> força logout local
    if (data.me === null) {
      setToken(null);
      useStore.setState({ sessionId: null });
      return false;
    }
    const patch: Record<string, any> = {};
    for (const k of DATA_KEYS) {
      if (data[k] === undefined) continue;
      // mensagens: faz merge para não apagar msgs otimistas ainda não confirmadas pelo servidor
      if (k === "messages" && Date.now() - lastActionAt < 5000) {
        const local = (useStore.getState().messages ?? {}) as Record<string, any[]>;
        const srvMsgs = (data.messages ?? {}) as Record<string, any[]>;
        const merged: Record<string, any[]> = {};
        const cids = new Set([...Object.keys(srvMsgs), ...Object.keys(local)]);
        for (const cid of cids) {
          const srv = srvMsgs[cid] ?? [];
          const srvIds = new Set(srv.map((m: any) => m.id));
          const pending = (local[cid] ?? []).filter(
            (m: any) => !srvIds.has(m.id) && m.ts > Date.now() - 20000
          );
          merged[cid] = [...srv, ...pending].sort((a, b) => a.ts - b.ts).slice(-500);
        }
        patch.messages = merged;
        continue;
      }
      patch[k] = data[k];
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
        lastActionAt = Date.now();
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
  // já tem sessão + token -> inicia
  const tryStart = () => {
    if (useStore.getState().sessionId && getToken()) void start();
  };
  tryStart();
  // sessão pode chegar depois (login)
  let lastSession = useStore.getState().sessionId;
  useStore.subscribe((s) => {
    if (s.sessionId && s.sessionId !== lastSession && getToken()) void start();
    lastSession = s.sessionId;
  });
}
