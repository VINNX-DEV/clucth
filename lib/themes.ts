/** Temas de UI — mudam fundo e paleta via data-theme no <html> */

export type ThemeDef = {
  id: string;
  label: string;
  desc: string;
  swatch: string[];
  minTier?: "bronze" | "prata" | "ouro" | "platina" | "diamante" | "obscuro" | "supremo";
};

export const THEMES: ThemeDef[] = [
  { id: "default", label: "Clutch Monocromático", desc: "Preto e prata — o visual padrão.", swatch: ["#000000", "#e8e8e8", "#737373"] },
  { id: "naruto", label: "Naruto", desc: "Laranja da folha e azul chakra.", swatch: ["#0b1220", "#ff7a00", "#3b82f6"], minTier: "prata" },
  { id: "mangekyou", label: "Mangekyou Sharingan", desc: "Roxo profundo com vermelho Sharingan.", swatch: ["#0a0010", "#ff1e3c", "#8b5cf6"], minTier: "ouro" },
  { id: "cyberpunk", label: "Cyberpunk", desc: "Neon rosa e ciano sobre preto.", swatch: ["#0a0014", "#ff2bd6", "#00e5ff"], minTier: "platina" },
  { id: "matrix", label: "Matrix", desc: "Verde terminal sobre preto.", swatch: ["#000a00", "#22c55e", "#86efac"], minTier: "diamante" },
];

export const TIER_ORDER = ["bronze", "prata", "ouro", "platina", "diamante", "obscuro", "supremo"];

/** Pode usar o tema? (default = livre; demais exigem VIP do tier mínimo) */
export function canUseTheme(themeId: string, userTier?: string | null): boolean {
  const t = THEMES.find((x) => x.id === themeId);
  if (!t?.minTier) return true;
  if (!userTier) return false;
  return TIER_ORDER.indexOf(userTier) >= TIER_ORDER.indexOf(t.minTier);
}

const THEME_KEY = "cc-theme";

export const getTheme = () => {
  if (typeof window === "undefined") return "default";
  return localStorage.getItem(THEME_KEY) ?? "default";
};

export const applyTheme = (id: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(THEME_KEY, id);
  if (id === "default") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", id);
};
