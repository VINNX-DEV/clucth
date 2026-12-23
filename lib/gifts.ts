import {
  Crown, Flame, Gem, Heart, Rocket, Sparkles, Star, Trophy, Zap, Music, Ghost, Clover, HeartHandshake,
} from "lucide-react";

/** Catálogo de gifts — icon é componente lucide, giftId é o que vai pro banco.
 *  animated = só VIP Ouro+ pode enviar; vipOnly = figurinha exclusiva de VIP. */
export const GIFTS = [
  { id: "coroa", name: "Coroa", icon: Crown, color: "#e8e8e8" },
  { id: "coracao", name: "Coração", icon: Heart, color: "#e8e8e8" },
  { id: "foguete", name: "Foguete", icon: Rocket, color: "#cfcfcf" },
  { id: "chama", name: "Chama", icon: Flame, color: "#d4d4d4" },
  { id: "diamante", name: "Diamante", icon: Gem, color: "#b0b0b0" },
  { id: "trofeu", name: "Troféu", icon: Trophy, color: "#e0e0e0" },
  { id: "estrela", name: "Estrela", icon: Star, color: "#fafafa" },
  { id: "brilho", name: "Brilho", icon: Sparkles, color: "#e8e8e8" },
  /* animados / VIP */
  { id: "raio", name: "Raio Animado", icon: Zap, color: "#facc15", animated: true },
  { id: "nota", name: "Nota Musical", icon: Music, color: "#22d3ee", animated: true },
  { id: "fantasma", name: "Fantasma", icon: Ghost, color: "#a78bfa", animated: true, vipOnly: true },
  { id: "trevo", name: "Trevo da Sorte", icon: Clover, color: "#4ade80", animated: true, vipOnly: true },
  { id: "alianca", name: "Aliança", icon: HeartHandshake, color: "#f472b6", animated: true, vipOnly: true },
] as const;

export type GiftDef = (typeof GIFTS)[number];

export const giftById = (id: string): GiftDef | undefined => GIFTS.find((g) => g.id === id);
