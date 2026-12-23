/** Planos VIP — concedidos por owner/dev com plano e dias escolhidos no painel */

import type { VipTier } from "./types";

export type VipTierInfo = {
  id: VipTier;
  name: string;
  color: string;
  glow: string;
  animatedGifts: boolean;
  entranceEffect: boolean;
  profileStyle: boolean;
  badge: string;
  perks: string[];
};

export const VIP_TIERS: VipTierInfo[] = [
  {
    id: "bronze", name: "Bronze", color: "#cd7f32", glow: "#cd7f3266",
    animatedGifts: false, entranceEffect: false, profileStyle: false, badge: "🥉",
    perks: ["Tag VIP no perfil", "Cor de nome bronze", "Insígnia de tier"],
  },
  {
    id: "prata", name: "Prata", color: "#c0c0c0", glow: "#c0c0c066",
    animatedGifts: false, entranceEffect: false, profileStyle: true, badge: "🥈",
    perks: ["Tudo do Bronze", "Estilo de perfil prata", "Borda de avatar"],
  },
  {
    id: "ouro", name: "Ouro", color: "#ffd700", glow: "#ffd70066",
    animatedGifts: true, entranceEffect: true, profileStyle: true, badge: "🥇",
    perks: ["Tudo do Prata", "Figurinhas animadas", "Efeito de entrada ouro"],
  },
  {
    id: "platina", name: "Platina", color: "#e5e4e2", glow: "#e5e4e266",
    animatedGifts: true, entranceEffect: true, profileStyle: true, badge: "💠",
    perks: ["Tudo do Ouro", "Efeito de entrada platina", "Nome com brilho"],
  },
  {
    id: "diamante", name: "Diamante", color: "#67e8f9", glow: "#67e8f966",
    animatedGifts: true, entranceEffect: true, profileStyle: true, badge: "💎",
    perks: ["Tudo do Platina", "Banner animado", "Entrada cristal"],
  },
  {
    id: "obscuro", name: "Obscuro", color: "#8b5cf6", glow: "#8b5cf666",
    animatedGifts: true, entranceEffect: true, profileStyle: true, badge: "🌑",
    perks: ["Tudo do Diamante", "Tema obscuro exclusivo", "Entrada névoa"],
  },
  {
    id: "supremo", name: "Supremo", color: "#f472b6", glow: "#f472b666",
    animatedGifts: true, entranceEffect: true, profileStyle: true, badge: "👑",
    perks: ["Tudo do Obscuro", "Borda arco-íris animada", "Entrada suprema", "Destaque máximo"],
  },
];

export const vipTierInfo = (tier?: VipTier | null): VipTierInfo | null =>
  tier ? VIP_TIERS.find((t) => t.id === tier) ?? null : null;

/** VIP ativo considerando tier + expiração */
export function isVipTierActive(u?: { vip?: boolean; vipTier?: VipTier | null; vipUntil?: number | null } | null): boolean {
  if (!u) return false;
  if (u.vipTier && (!u.vipUntil || u.vipUntil > Date.now())) return true;
  return u.vip === true;
}

export function activeVipTier(u?: { vip?: boolean; vipTier?: VipTier | null; vipUntil?: number | null } | null): VipTierInfo | null {
  if (!u) return null;
  if (u.vipTier && (!u.vipUntil || u.vipUntil > Date.now())) return vipTierInfo(u.vipTier);
  return null;
}

/** Pode usar figurinhas animadas? (tier ouro+) */
export const canUseAnimatedGifts = (u?: { vip?: boolean; vipTier?: VipTier | null; vipUntil?: number | null } | null) => {
  const t = activeVipTier(u);
  return !!t?.animatedGifts;
};
