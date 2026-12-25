export type CosmeticKind = "decoration" | "profileEffect" | "frame" | "nameplate";

export type CosmeticItem = {
  id: string;
  kind: CosmeticKind;
  name: string;
  price: number;
  image: string; // /cosmetics/...
  rarity?: "common" | "rare" | "epic" | "legendary";
  tag?: string; // ex: NOVO
};

export const NAME_FONTS = [
  { id: "default", label: "Padrão" },
  { id: "sora", label: "Sora" },
  { id: "outfit", label: "Outfit" },
  { id: "space", label: "Space" },
  { id: "jakarta", label: "Jakarta" },
  { id: "syne", label: "Syne" },
  { id: "grotesk", label: "Grotesk" },
  { id: "playfair", label: "Playfair" },
  { id: "abril", label: "Abril" },
  { id: "cormorant", label: "Cormorant" },
  { id: "monoton", label: "Monoton" },
  { id: "caveat", label: "Caveat" },
  { id: "marker", label: "Marker" },
  { id: "press", label: "Press" },
  { id: "bungee", label: "Bungee" },
  { id: "righteous", label: "Righteous" },
  { id: "orbitron", label: "Orbitron" },
  { id: "tech", label: "Tech" },
];

export const NAME_EFFECTS = [
  { id: "solid", label: "Sólido" },
  { id: "gradient", label: "Gradiente" },
  { id: "neon", label: "Neon" },
  { id: "toon", label: "Desenho" },
  { id: "pop", label: "Pop" },
  { id: "gummy", label: "Gummy" },
  { id: "prism", label: "Prism" },
];

export const NAME_COLORS = [
  { id: "default", label: "Padrão", value: "" },
  { id: "mint", label: "Menta", value: "#34d399" },
  { id: "cyan", label: "Ciano", value: "#22d3ee" },
  { id: "blue", label: "Azul", value: "#60a5fa" },
  { id: "violet", label: "Violeta", value: "#a78bfa" },
  { id: "pink", label: "Rosa", value: "#f472b6" },
  { id: "gold", label: "Ouro", value: "#facc15" },
  { id: "orange", label: "Laranja", value: "#fb923c" },
  { id: "red", label: "Vermelho", value: "#f87171" },
  { id: "white", label: "Branco", value: "#f5f5f5" },
];

const img = (kind: CosmeticKind, id: string) => `/cosmetics/${kind}s/${id}.png`;

export const COSMETICS: CosmeticItem[] = [
  // Decorações de avatar (referência: fumaça, nuvem, fogo, etc)
  { id: "deco-fumaca", kind: "decoration", name: "Fumaça", price: 0, image: img("decoration", "fumaca"), rarity: "rare", tag: "NOVO" },
  { id: "deco-nuvem", kind: "decoration", name: "Nuvem", price: 590, image: img("decoration", "nuvem"), rarity: "rare" },
  { id: "deco-brasas", kind: "decoration", name: "Brasas", price: 790, image: img("decoration", "brasas"), rarity: "epic" },
  { id: "deco-neon", kind: "decoration", name: "Neon Ring", price: 990, image: img("decoration", "neon-ring"), rarity: "epic" },
  { id: "deco-glitch", kind: "decoration", name: "Glitch", price: 1290, image: img("decoration", "glitch"), rarity: "legendary" },
  { id: "deco-coroa", kind: "decoration", name: "Coroa", price: 1490, image: img("decoration", "coroa"), rarity: "legendary" },
  // Molduras de perfil
  { id: "frame-default", kind: "frame", name: "Padrão", price: 0, image: img("frame", "default"), rarity: "common" },
  { id: "frame-espinhos", kind: "frame", name: "Espinhos", price: 990, image: img("frame", "espinhos"), rarity: "epic" },
  { id: "frame-asas", kind: "frame", name: "Asas", price: 990, image: img("frame", "asas"), rarity: "epic" },
  { id: "frame-chamas", kind: "frame", name: "Chamas", price: 1290, image: img("frame", "chamas"), rarity: "legendary" },
  { id: "frame-vip", kind: "frame", name: "VIP", price: 1490, image: img("frame", "vip"), rarity: "legendary" },
  { id: "frame-neon", kind: "frame", name: "Neon", price: 790, image: img("frame", "neon"), rarity: "rare" },
  // Efeitos de perfil (assets PNG/VFX)
  { id: "fx-nunca-mais", kind: "profileEffect", name: "Nunca Mais", price: 1599, image: img("profileEffect", "nunca-mais"), rarity: "legendary" },
  { id: "fx-lobo", kind: "profileEffect", name: "Lobo Espiritual", price: 1599, image: img("profileEffect", "lobo"), rarity: "legendary" },
  { id: "fx-raios", kind: "profileEffect", name: "Raios", price: 1290, image: img("profileEffect", "raios"), rarity: "epic" },
  { id: "fx-fogo", kind: "profileEffect", name: "Fogo", price: 1290, image: img("profileEffect", "fogo"), rarity: "epic" },
  { id: "fx-glitch", kind: "profileEffect", name: "Glitch", price: 990, image: img("profileEffect", "glitch"), rarity: "rare" },
  { id: "fx-sakura", kind: "profileEffect", name: "Sakura", price: 990, image: img("profileEffect", "sakura"), rarity: "rare" },
  // Placas de identificação (nameplates)
  { id: "np-default", kind: "nameplate", name: "Padrão", price: 0, image: img("nameplate", "default"), rarity: "common" },
  { id: "np-lobo", kind: "nameplate", name: "Lobo Espiritual Noir", price: 1599, image: img("nameplate", "lobo-noir"), rarity: "legendary" },
  { id: "np-neon", kind: "nameplate", name: "Neon", price: 990, image: img("nameplate", "neon"), rarity: "epic" },
  { id: "np-carbono", kind: "nameplate", name: "Carbono", price: 790, image: img("nameplate", "carbono"), rarity: "rare" },
  { id: "np-galaxia", kind: "nameplate", name: "Galáxia", price: 1290, image: img("nameplate", "galaxia"), rarity: "epic" },
];

export const cosmeticsByKind = (kind: CosmeticKind) => COSMETICS.filter((c) => c.kind === kind);
export const cosmeticById = (id: string | null | undefined) => COSMETICS.find((c) => c.id === id);
