export type CosmeticKind = "decoration" | "profileEffect" | "frame" | "nameplate";

export type CosmeticItem = {
  id: string;
  kind: CosmeticKind;
  name: string;
  price: number;
  image: string; // vazio = render por c?digo
  rarity?: "common" | "rare" | "epic" | "legendary";
  tag?: string;
  code?: string;
};

export const NAME_FONTS = [
  { id: "default", label: "Padr?o" },{ id: "sora", label: "Sora" },{ id: "space", label: "Space" },{ id: "bebas", label: "Bebas" },
  { id: "chakra", label: "Chakra" },{ id: "orbitron", label: "Orbitron" },{ id: "righteous", label: "Righteous" },{ id: "bungee", label: "Bungee" },
  { id: "press", label: "Press" },{ id: "monoton", label: "Monoton" },{ id: "playfair", label: "Playfair" },{ id: "cinzel", label: "Cinzel" },
  { id: "abril", label: "Abril" },{ id: "lobster", label: "Lobster" },{ id: "pacifico", label: "Pacifico" },{ id: "caveat", label: "Caveat" },{ id: "marker", label: "Marker" },
];
export const NAME_EFFECTS = [
  { id: "solid", label: "S?lido" },{ id: "gradient", label: "Gradiente" },{ id: "neon", label: "Neon" },
  { id: "toon", label: "Desenho" },{ id: "pop", label: "Pop" },{ id: "gummy", label: "Gummy" },{ id: "prism", label: "Prism" },
];
export const NAME_COLORS = [
  { id: "default", label: "Padr?o", value: "" },{ id: "mint", label: "Menta", value: "#34d399" },{ id: "cyan", label: "Ciano", value: "#22d3ee" },
  { id: "blue", label: "Azul", value: "#60a5fa" },{ id: "violet", label: "Violeta", value: "#a78bfa" },{ id: "pink", label: "Rosa", value: "#f472b6" },
  { id: "gold", label: "Ouro", value: "#facc15" },{ id: "orange", label: "Laranja", value: "#fb923c" },{ id: "red", label: "Vermelho", value: "#f87171" },{ id: "white", label: "Branco", value: "#f5f5f5" },
];

export const COSMETICS: CosmeticItem[] = [
  { id: "deco-neon", kind: "decoration", name: "Neon Ring", price: 300, image: "", code: "neon", rarity: "rare" },
  { id: "deco-fogo", kind: "decoration", name: "Fogo", price: 450, image: "", code: "fire", rarity: "epic" },
  { id: "deco-gelo", kind: "decoration", name: "Gelo", price: 450, image: "", code: "ice", rarity: "epic" },
  { id: "deco-toxic", kind: "decoration", name: "T?xico", price: 500, image: "", code: "toxic", rarity: "epic" },
  { id: "deco-royal", kind: "decoration", name: "Royal", price: 700, image: "", code: "royal", rarity: "legendary" },
  { id: "deco-glitch", kind: "decoration", name: "Glitch", price: 600, image: "", code: "glitch", rarity: "epic" },

  { id: "fx-neon", kind: "profileEffect", name: "Neon Pulse", price: 500, image: "", code: "neon", rarity: "rare" },
  { id: "fx-storm", kind: "profileEffect", name: "Storm", price: 800, image: "", code: "storm", rarity: "epic" },
  { id: "fx-fire", kind: "profileEffect", name: "Fogo", price: 800, image: "", code: "fire", rarity: "epic" },
  { id: "fx-aurora", kind: "profileEffect", name: "Aurora", price: 900, image: "", code: "aurora", rarity: "legendary" },

  { id: "frame-neon", kind: "frame", name: "Neon", price: 400, image: "", code: "neon", rarity: "rare" },
  { id: "frame-gold", kind: "frame", name: "Ouro", price: 700, image: "", code: "gold", rarity: "legendary" },
  { id: "frame-ice", kind: "frame", name: "Gelo", price: 500, image: "", code: "ice", rarity: "epic" },

  { id: "np-neon", kind: "nameplate", name: "Neon", price: 350, image: "", code: "neon", rarity: "rare" },
  { id: "np-carbon", kind: "nameplate", name: "Carbono", price: 450, image: "", code: "carbon", rarity: "epic" },
  { id: "np-gold", kind: "nameplate", name: "Ouro", price: 700, image: "", code: "gold", rarity: "legendary" },
];

export const cosmeticsByKind = (kind: CosmeticKind) => COSMETICS.filter((c) => c.kind === kind);
export const cosmeticById = (id: string | null | undefined) => COSMETICS.find((c) => c.id === id);
