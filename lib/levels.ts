/** Níveis de servidor — clutch impulse e limite de emojis custom */
export const SERVER_LEVELS = [
  { level: 0, label: "Recruta", impulseMax: 0, emojiMax: 10 },
  { level: 1, label: "Squad", impulseMax: 2, emojiMax: 20 },
  { level: 2, label: "Clã", impulseMax: 5, emojiMax: 25 },
  { level: 3, label: "Império", impulseMax: 10, emojiMax: 35 },
] as const;

export const levelInfo = (level?: number) =>
  SERVER_LEVELS[Math.min(Math.max(level ?? 0, 0), SERVER_LEVELS.length - 1)];
