import {
  Crown, Flame, Gem, Heart, Rocket, Sparkles, Star, Trophy, Zap, Music, Ghost, Clover, HeartHandshake,
} from "lucide-react";
import { GIFT_META } from "./giftMeta";

const ICONS: Record<string, typeof Crown> = {
  coroa: Crown, coracao: Heart, foguete: Rocket, chama: Flame, diamante: Gem,
  trofeu: Trophy, estrela: Star, brilho: Sparkles,
  raio: Zap, nota: Music, fantasma: Ghost, trevo: Clover, alianca: HeartHandshake,
};

/** Catálogo de gifts — icon é componente lucide; metadados (animado/VIP) vêm de giftMeta */
export const GIFTS = GIFT_META.map((g) => ({ ...g, icon: ICONS[g.id] ?? Star }));

export type GiftDef = (typeof GIFTS)[number];

export const giftById = (id: string): GiftDef | undefined => GIFTS.find((g) => g.id === id);
