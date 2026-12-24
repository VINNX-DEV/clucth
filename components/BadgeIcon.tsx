"use client";

import { Crown, Shield, Star, Zap, Gem, Flame, Bot, Code2, Sparkles, Award } from "lucide-react";

const TAG_ICONS: Record<string, typeof Crown> = {
  OWNER: Crown,
  DEV: Code2,
  BOT: Bot,
  OFICIAL: Shield,
  VIP: Star,
  "VIP+": Gem,
  ARTISTA: Sparkles,
  QA: Award,
  MOD: Shield,
};

const TIERS = [
  { id: "iniciante", label: "Iniciante", color: "#9ca3af", days: 0 },
  { id: "bronze", label: "Bronze", color: "#cd7f32", days: 30 },
  { id: "prata", label: "Prata", color: "#c0c0c0", days: 90 },
  { id: "ouro", label: "Ouro", color: "#ffd700", days: 180 },
];

export function badgeTier(createdAt?: number) {
  const days = createdAt ? Math.floor((Date.now() - createdAt) / 86400000) : 0;
  let tier = TIERS[0];
  for (const t of TIERS) if (days >= t.days) tier = t;
  const next = TIERS.find((t) => t.days > days);
  return { tier, days, next };
}

/** Insígnia só com ícone (sem nome), com evolução por tempo de conta */
export function BadgeIcon({ tag, createdAt, size = 16 }: { tag: string; createdAt?: number; size?: number }) {
  const Icon = TAG_ICONS[tag.toUpperCase()] ?? Zap;
  const { tier, days, next } = badgeTier(createdAt);
  const title = `${tag} • ${tier.label}${next ? ` — faltam ${next.days - days} dias para ${next.label}` : " — nível máximo"}`;
  return (
    <span
      title={title}
      className="inline-flex items-center justify-center rounded-md border p-1"
      style={{ borderColor: `${tier.color}66`, background: `${tier.color}18`, color: tier.color }}
    >
      <Icon size={size} />
    </span>
  );
}

export function BadgeRow({ tags, createdAt, size = 16 }: { tags: string[]; createdAt?: number; size?: number }) {
  if (!tags?.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <BadgeIcon key={t} tag={t} createdAt={createdAt} size={size} />
      ))}
    </div>
  );
}
