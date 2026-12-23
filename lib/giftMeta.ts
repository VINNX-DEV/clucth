/** Metadados dos gifts (sem React) — usados no servidor/core e no catálogo visual */

export type GiftMeta = {
  id: string;
  name: string;
  color: string;
  animated?: boolean;
  vipOnly?: boolean;
};

export const GIFT_META: GiftMeta[] = [
  { id: "coroa", name: "Coroa", color: "#e8e8e8" },
  { id: "coracao", name: "Coração", color: "#e8e8e8" },
  { id: "foguete", name: "Foguete", color: "#cfcfcf" },
  { id: "chama", name: "Chama", color: "#d4d4d4" },
  { id: "diamante", name: "Diamante", color: "#b0b0b0" },
  { id: "trofeu", name: "Troféu", color: "#e0e0e0" },
  { id: "estrela", name: "Estrela", color: "#fafafa" },
  { id: "brilho", name: "Brilho", color: "#e8e8e8" },
  { id: "raio", name: "Raio Animado", color: "#facc15", animated: true },
  { id: "nota", name: "Nota Musical", color: "#22d3ee", animated: true },
  { id: "fantasma", name: "Fantasma", color: "#a78bfa", animated: true, vipOnly: true },
  { id: "trevo", name: "Trevo da Sorte", color: "#4ade80", animated: true, vipOnly: true },
  { id: "alianca", name: "Aliança", color: "#f472b6", animated: true, vipOnly: true },
];

export const giftMetaById = (id: string) => GIFT_META.find((g) => g.id === id);
