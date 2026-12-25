"use client";

/** Cliente da API própria do Clutch */

const TOKEN_KEY = "cc-token";
const SESSION_TOKEN_KEY = "cc-token-session";
const SESSION_HINT_KEY = "cc-session-id";
const SESSION_HINT_SESSION_KEY = "cc-session-id-session";

const safeGet = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };
const safeSet = (s: Storage, k: string, v: string) => { try { s.setItem(k, v); } catch {} };
const safeDel = (s: Storage, k: string) => { try { s.removeItem(k); } catch {} };

const store = (key: string, t: string | null) => {
  if (t) safeSet(localStorage, key, t);
  else safeDel(localStorage, key);
};
const sessionStore = (key: string, t: string | null) => {
  if (t) safeSet(sessionStorage, key, t);
  else safeDel(sessionStorage, key);
};

export const getToken = () => {
  if (typeof window === "undefined") return null;
  return safeGet(sessionStorage, SESSION_TOKEN_KEY) ?? safeGet(localStorage, TOKEN_KEY);
};

/** remember=true -> localStorage (persiste entre sessões); false -> sessionStorage (só esta aba) */
export const setToken = (t: string | null, remember = true) => {
  if (typeof window === "undefined") return;
  if (!t) {
    store(TOKEN_KEY, null);
    sessionStore(SESSION_TOKEN_KEY, null);
    return;
  }
  if (remember) {
    store(TOKEN_KEY, t);
    sessionStore(SESSION_TOKEN_KEY, null);
  } else {
    sessionStore(SESSION_TOKEN_KEY, t);
    store(TOKEN_KEY, null);
  }
};

export const getSessionHint = () => {
  if (typeof window === "undefined") return null;
  return safeGet(sessionStorage, SESSION_HINT_SESSION_KEY) ?? safeGet(localStorage, SESSION_HINT_KEY);
};

export const setSessionHint = (id: string | null, remember = true) => {
  if (typeof window === "undefined") return;
  if (!id) {
    store(SESSION_HINT_KEY, null);
    sessionStore(SESSION_HINT_SESSION_KEY, null);
    return;
  }
  if (remember) {
    store(SESSION_HINT_KEY, id);
    sessionStore(SESSION_HINT_SESSION_KEY, null);
  } else {
    sessionStore(SESSION_HINT_SESSION_KEY, id);
    store(SESSION_HINT_KEY, null);
  }
};

export const isRemembered = () => {
  if (typeof window === "undefined") return true;
  return safeGet(localStorage, TOKEN_KEY) !== null;
};

async function req<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`);
  return data as T;
}

interface ApiClient {
  health: () => Promise<{ ok: boolean }>;
  register: (username: string, displayName: string, password: string, email: string) => Promise<{ token: string; user: any }>;
  login: (username: string, password: string) => Promise<{ token: string; user: any }>;
  logout: () => Promise<void>;
  state: () => Promise<Record<string, any>>;
  inviteInfo: (code: string) => Promise<{ code: string; server: { name: string; description: string; banner: string; logo: string | null; memberCount: number; onlineCount: number } }>;
  action: (name: string, args: any[]) => Promise<{ ok: boolean; error?: string; result?: any }>;
  createBot: (name: string) => Promise<{ bot: any; token: string }>;
  listBots: () => Promise<{ bots: any[] }>;
  regenBotToken: (botId: string) => Promise<{ token: string }>;
  addBotToServer: (botId: string, serverId: string) => Promise<{ ok: boolean }>;
  removeBotFromServer: (botId: string, serverId: string) => Promise<{ ok: boolean }>;
  deleteBot: (botId: string) => Promise<{ ok: boolean }>;
  restoreUser: (user: any) => Promise<{ ok: boolean; restored?: boolean }>;
}

export const api: ApiClient = {
  health: () => req<{ ok: boolean }>("/api/health"),

  register: (username: string, displayName: string, password: string, email: string) =>
    req<{ token: string; user: any }>("/api/register", {
      method: "POST",
      body: JSON.stringify({ username, displayName, password, email }),
    }),

  login: (username: string, password: string) =>
    req<{ token: string; user: any }>("/api/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  logout: () =>
    req("/api/logout", { method: "POST", body: "{}" }).catch(() => {}),

  state: () => req<Record<string, any>>("/api/state"),

  inviteInfo: (code: string) =>
    req<{ code: string; server: { name: string; description: string; banner: string; logo: string | null; memberCount: number; onlineCount: number } }>(
      `/api/invite/${encodeURIComponent(code)}`
    ),

  action: (name: string, args: any[] = []) =>
    req<{ ok: boolean; error?: string; result?: any }>("/api/action", {
      method: "POST",
      body: JSON.stringify({ name, args }),
    }),

  /* ---------- bots ---------- */
  createBot: (name: string) =>
    req<{ bot: any; token: string }>("/api/bots", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  listBots: () =>
    req<{ bots: any[] }>("/api/bots"),
  regenBotToken: (botId: string) =>
    req<{ token: string }>(`/api/bots/${botId}/token`, { method: "POST", body: "{}" }),
  addBotToServer: (botId: string, serverId: string) =>
    req<{ ok: boolean }>(`/api/bots/${botId}/servers`, {
      method: "POST",
      body: JSON.stringify({ serverId }),
    }),
  removeBotFromServer: (botId: string, serverId: string) =>
    req<{ ok: boolean }>(`/api/bots/${botId}/servers/${serverId}`, { method: "DELETE" }),
  deleteBot: (botId: string) =>
    req<{ ok: boolean }>(`/api/bots/${botId}`, { method: "DELETE" }),
  restoreUser: (user: any) =>
    req<{ ok: boolean; restored?: boolean }>("/api/restore", {
      method: "POST",
      body: JSON.stringify({ user }),
    }),
};
