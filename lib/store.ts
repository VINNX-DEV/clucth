"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { coreCreator, type State } from "./core";

export * from "./core";

export const isVipActive = (user: State["users"][0]) => {
  if (!user) return false;
  if (user.vipTier && (!user.vipUntil || user.vipUntil > Date.now())) return true;
  if (user.vip && user.vipCoinsUntil && user.vipCoinsUntil > Date.now()) return true;
  return user.vip === true;
};

// storage seguro: vídeos/GIFs grandes podem estourar a cota do localStorage
const safeStorage = {
  getItem: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  setItem: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* cota cheia — estado segue em memória e sincroniza pelo servidor */ } },
  removeItem: (k: string) => { try { localStorage.removeItem(k); } catch {} },
};

export const useStore = create<State>()(
  persist(coreCreator as any, {
      name: "clutch-store-v17",
      version: 2,
      storage: safeStorage as any,
      migrate: (persisted: any) => {
        // v1 -> v2: friends/blockedIds eram arrays globais, agora são por usuário
        if (persisted && Array.isArray(persisted.friends)) persisted.friends = {};
        if (persisted && Array.isArray(persisted.blockedIds)) persisted.blockedIds = {};
        if (persisted && Array.isArray(persisted.mutedIds)) persisted.mutedIds = {};
        return persisted;
      },
      partialize: (s) => ({
        users: s.users, servers: s.servers, channels: s.channels, dms: s.dms,
        messages: s.messages,
        // "lembrar de mim" desligado -> sessão não persiste entre visitas
        sessionId: typeof window !== "undefined" && localStorage.getItem("cc-remember") === "0" ? undefined : s.sessionId,
        friends: s.friends,
        friendRequests: s.friendRequests, blockedIds: s.blockedIds,
        customEmojis: s.customEmojis, settings: s.settings, mutedIds: s.mutedIds,
        pendingResets: s.pendingResets,
      }),
    })
);

if (typeof window !== "undefined" && useStore.persist) {
  useStore.persist.onFinishHydration(() => useStore.getState().setHydrated());
  if (useStore.persist.hasHydrated()) useStore.getState().setHydrated();
}

// sync com a API própria (só no cliente, depois da store existir)
if (typeof window !== "undefined") {
  void import("./sync").then((m) => m.initSync());
}
