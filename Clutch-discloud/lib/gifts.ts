import { Crown, Flame, Gem, Heart, Rocket, Sparkles, Star, Trophy } from "lucide-react";

/** Catálogo de gifts — icon é componente lucide, giftId é o que vai pro banco */
export const GIFTS = [
  { id: "coroa", name: "Coroa", icon: Crown, color: "#e8e8e8" },
  { id: "coracao", name: "Coração", icon: Heart, color: "#e8e8e8" },
  { id: "foguete", name: "Foguete", icon: Rocket, color: "#cfcfcf" },
  { id: "chama", name: "Chama", icon: Flame, color: "#d4d4d4" },
  { id: "diamante", name: "Diamante", icon: Gem, color: "#b0b0b0" },
  { id: "trofeu", name: "Troféu", icon: Trophy, color: "#e0e0e0" },
  { id: "estrela", name: "Estrela", icon: Star, color: "#fafafa" },
  { id: "brilho", name: "Brilho", icon: Sparkles, color: "#9a9a9a" },
] as const;

export type GiftId = (typeof GIFTS)[number]["id"];

export const giftById = (id: string) => GIFTS.find((g) => g.id === id) ?? GIFTS[0];
