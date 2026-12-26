/** Temas de UI — paleta completa aplicada via CSS vars no <html> */

export type ThemePalette = {
  void: string;
  abyss: string;
  panel: string;
  panel2: string;
  edge: string;
  cyan: string;
  pink: string;
  purple: string;
  lime: string;
  amber: string;
  ink: string;
  inkDim: string;
  bg: string;
  bgImage?: string;
  toggle?: string;
  glassAlpha?: number;
  glassBlur?: number;
  msgAlpha?: number;
};

export type ThemeDef = {
  id: string;
  label: string;
  desc: string;
  palette: ThemePalette;
  minTier?: "bronze" | "prata" | "ouro" | "platina" | "diamante" | "obscuro" | "supremo";
  custom?: boolean;
};

const P = (
  void_: string, abyss: string, panel: string, panel2: string, edge: string,
  cyan: string, pink: string, purple: string, lime: string, amber: string,
  ink: string, inkDim: string, bg: string
): ThemePalette => ({ void: void_, abyss, panel, panel2, edge, cyan, pink, purple, lime, amber, ink, inkDim, bg });

export const THEMES: ThemeDef[] = [
  {
    id: "default", label: "Dark", desc: "Preto e prata — o visual padrão do Clutch.",
    palette: P("#000000", "#080808", "#0d0d0d", "#121212", "#262626", "#e8e8e8", "#b0b0b0", "#d4d4d4", "#e8e8e8", "#d4d4d4", "#ededed", "#737373", "#000000"),
  },
  {
    id: "midnight", label: "Midnight", desc: "Azul-noite profundo com acentos suaves.",
    palette: P("#05070f", "#0a0f1c", "#101828", "#16203a", "#243352", "#7dd3fc", "#a78bfa", "#c4b5fd", "#67e8f9", "#fbbf24", "#e2e8f0", "#7c8aa5", "linear-gradient(180deg,#05070f 0%,#0a1224 100%)"),
  },
  {
    id: "amoled", label: "AMOLED", desc: "Preto absoluto para telas OLED.",
    palette: P("#000000", "#000000", "#000000", "#0a0a0a", "#1a1a1a", "#ffffff", "#d4d4d4", "#e5e5e5", "#ffffff", "#f5f5f5", "#ffffff", "#8a8a8a", "#000000"),
  },
  {
    id: "light", label: "Light", desc: "Claro e limpo para ambientes iluminados.",
    palette: P("#f5f6f8", "#ffffff", "#ffffff", "#eef0f4", "#d7dbe3", "#2563eb", "#7c3aed", "#6366f1", "#0ea5e9", "#d97706", "#111827", "#6b7280", "linear-gradient(180deg,#f7f8fa 0%,#e9ecf2 100%)"),
  },
  {
    id: "graphite", label: "Graphite", desc: "Cinza grafite neutro e discreto.",
    palette: P("#0e0e10", "#16161a", "#1c1c21", "#24242b", "#34343d", "#d4d4d8", "#a1a1aa", "#c4c4cc", "#e4e4e7", "#facc15", "#f4f4f5", "#8b8b96", "linear-gradient(180deg,#0e0e10 0%,#1a1a1f 100%)"),
  },
  {
    id: "cyberpunk", label: "Cyberpunk", desc: "Neon rosa e ciano sobre preto.",
    palette: P("#0a0014", "#12001e", "#1a0a2a", "#241038", "#43206b", "#00e5ff", "#ff2bd6", "#b967ff", "#7df9ff", "#ffd166", "#f5e9ff", "#9b8ab5", "radial-gradient(circle at 20% 20%,#2a0a3a 0%,#0a0014 60%),radial-gradient(circle at 80% 80%,#0a2a3a 0%,transparent 60%)"),
    minTier: "platina",
  },
  {
    id: "purple", label: "Purple Neon", desc: "Roxo elétrico com brilho neon.",
    palette: P("#0b0616", "#130a24", "#1a0f30", "#241542", "#3d2468", "#c084fc", "#e879f9", "#a855f7", "#d8b4fe", "#f0abfc", "#f3e8ff", "#9d8bbd", "radial-gradient(circle at 50% 0%,#2a1050 0%,#0b0616 70%)"),
    minTier: "ouro",
  },
  {
    id: "ocean", label: "Ocean", desc: "Azul-marinho com ondas de ciano.",
    palette: P("#03121c", "#062030", "#0a2c40", "#0e3a52", "#1a5570", "#38bdf8", "#22d3ee", "#67e8f9", "#7dd3fc", "#fde68a", "#e0f2fe", "#7fa8bd", "linear-gradient(180deg,#03121c 0%,#0a2c40 100%)"),
  },
  {
    id: "crimson", label: "Crimson", desc: "Vermelho sangue com preto profundo.",
    palette: P("#120305", "#1c0508", "#26070c", "#330a12", "#5a1220", "#ef4444", "#f87171", "#fb7185", "#fca5a5", "#fbbf24", "#fee2e2", "#b08080", "radial-gradient(circle at 50% 0%,#3a0a14 0%,#120305 70%)"),
    minTier: "prata",
  },
  {
    id: "mangekyou", label: "Mangekyou Sharingan", desc: "Roxo profundo com vermelho Sharingan.",
    palette: P("#0a0010", "#12001c", "#1a0a26", "#241034", "#3b1d52", "#ff1e3c", "#8b5cf6", "#c084fc", "#ff4d6d", "#f472b6", "#f5e9ff", "#9b8ab5", "radial-gradient(circle at 50% 40%,#2a0a3a 0%,#0a0010 70%)"),
    minTier: "ouro",
  },
  {
    id: "naruto", label: "Naruto", desc: "Laranja da folha e azul chakra.",
    palette: P("#0b1220", "#101a2e", "#16223b", "#1e2f50", "#2f4670", "#3b82f6", "#ff7a00", "#fb923c", "#60a5fa", "#ffb347", "#e8eefc", "#8fa3c4", "linear-gradient(160deg,#0b1220 0%,#1a2740 60%,#3a2410 100%)"),
    minTier: "prata",
  },
  {
    id: "matrix", label: "Matrix", desc: "Verde terminal sobre preto.",
    palette: P("#000a00", "#001200", "#001a00", "#002400", "#0b3b0b", "#22c55e", "#86efac", "#4ade80", "#22c55e", "#86efac", "#dcfce7", "#5f9e6f", "linear-gradient(180deg,#000a00 0%,#001a00 100%)"),
    minTier: "diamante",
  },
];

export const TIER_ORDER = ["bronze", "prata", "ouro", "platina", "diamante", "obscuro", "supremo"];

const CUSTOM_KEY = "cc-custom-themes";
const THEME_KEY = "cc-theme";

const PALETTE_KEYS: (keyof ThemePalette)[] = [
  "void", "abyss", "panel", "panel2", "edge", "cyan", "pink", "purple",
  "lime", "amber", "ink", "inkDim", "bg",
];

/** valida um tema vindo de fora (import/localStorage) — descarta paletas incompletas */
export const sanitizeTheme = (t: any): ThemeDef | null => {
  if (!t || typeof t !== "object" || typeof t.id !== "string" || !t.id) return null;
  const p = t.palette;
  if (!p || typeof p !== "object") return null;
  const palette = {} as ThemePalette;
  for (const k of PALETTE_KEYS) {
    const v = p[k];
    if (typeof v !== "string" || !v.trim() || v.length > 200) return null;
     (palette as any)[k] = v;
  }
  if (typeof p.bgImage === "string" && p.bgImage.length < 2_000_000) palette.bgImage = p.bgImage;
  if (typeof p.toggle === "string" && p.toggle) palette.toggle = p.toggle;
  if (typeof p.glassAlpha === "number") palette.glassAlpha = Math.max(0.15, Math.min(1, p.glassAlpha));
  if (typeof p.glassBlur === "number") palette.glassBlur = Math.max(0, Math.min(30, p.glassBlur));
  if (typeof p.msgAlpha === "number") palette.msgAlpha = Math.max(0, Math.min(1, p.msgAlpha));
  return {
    id: String(t.id).slice(0, 60),
    label: String(t.label ?? "Tema personalizado").slice(0, 60),
    desc: String(t.desc ?? "").slice(0, 120),
    palette,
    custom: true,
  };
};

export const getCustomThemes = (): ThemeDef[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    return arr.map(sanitizeTheme).filter((t): t is ThemeDef => !!t);
  } catch { return []; }
};

export const saveCustomThemes = (list: ThemeDef[]) => {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(list)); } catch {}
};

export const allThemes = (): ThemeDef[] => [...THEMES, ...getCustomThemes()];

export const themeById = (id: string): ThemeDef | undefined => allThemes().find((t) => t.id === id);

/** Pode usar o tema? (default = livre; demais exigem VIP do tier mínimo) */
export function canUseTheme(themeId: string, userTier?: string | null): boolean {
  const t = themeById(themeId);
  if (!t?.minTier) return true;
  if (!userTier) return false;
  return TIER_ORDER.indexOf(userTier) >= TIER_ORDER.indexOf(t.minTier);
}

export const getTheme = () => {
  if (typeof window === "undefined") return "default";
  return localStorage.getItem(THEME_KEY) ?? "default";
};

/** aplica a paleta do tema como CSS vars no <html> */
export const applyTheme = (id: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(THEME_KEY, id);
  const t = themeById(id);
  const root = document.documentElement;
  if (!t) { root.removeAttribute("data-theme"); return; }
  const p = t.palette;
  root.setAttribute("data-theme", id);
  root.style.setProperty("--color-void", p.void);
  root.style.setProperty("--color-abyss", p.abyss);
  root.style.setProperty("--color-panel", p.panel);
  root.style.setProperty("--color-panel-2", p.panel2);
  root.style.setProperty("--color-edge", p.edge);
  root.style.setProperty("--color-neon-cyan", p.cyan);
  root.style.setProperty("--color-neon-pink", p.pink);
  root.style.setProperty("--color-neon-purple", p.purple);
  root.style.setProperty("--color-neon-lime", p.lime);
  root.style.setProperty("--color-neon-amber", p.amber);
  root.style.setProperty("--color-ink", p.ink);
  root.style.setProperty("--color-ink-dim", p.inkDim);
  root.style.setProperty("--clutch-bg", p.bg);
  root.style.setProperty("--color-toggle", p.toggle || p.cyan);
  root.style.setProperty("--glass-alpha", String(p.glassAlpha ?? 1));
  root.style.setProperty("--glass-blur", `${p.glassBlur ?? 8}px`);
  root.style.setProperty("--msg-alpha", String(p.msgAlpha ?? 0));
  if (p.bgImage) {
    root.style.setProperty("--clutch-bg-image", `url("${p.bgImage}")`);
    root.setAttribute("data-has-bgimg", "1");
  } else {
    root.style.removeProperty("--clutch-bg-image");
    root.removeAttribute("data-has-bgimg");
  }
};

/** densidade da interface */
export type Density = "compact" | "comfortable" | "expanded";
const DENSITY_KEY = "cc-density";

export const getDensity = (): Density => {
  if (typeof window === "undefined") return "comfortable";
  return (localStorage.getItem(DENSITY_KEY) as Density) ?? "comfortable";
};

export const applyDensity = (d: Density) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(DENSITY_KEY, d);
  document.documentElement.setAttribute("data-density", d);
};
