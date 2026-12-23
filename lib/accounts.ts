"use client";

/** Contas salvas neste dispositivo — troca de conta sem logout */

export type SavedAccount = {
  id: string;
  username: string;
  displayName: string;
  avatar: string | null;
  token: string;
};

const KEY = "cc-accounts";
const MAX = 8;

export const listAccounts = (): SavedAccount[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
};

export const saveAccount = (a: SavedAccount) => {
  if (typeof window === "undefined") return;
  const list = listAccounts().filter((x) => x.id !== a.id);
  list.unshift(a);
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
};

export const removeAccount = (id: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(listAccounts().filter((x) => x.id !== id)));
};
