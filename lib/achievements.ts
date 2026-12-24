import { MessageSquare, Flame, Rocket, Gem, ShieldCheck, Users, Crown, Star, Zap, Code2 } from "lucide-react";

export type Achievement = {
  id: string;
  label: string;
  desc: string;
  icon: typeof Crown;
  color: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: "primeira-msg", label: "Primeira mensagem", desc: "Enviou a primeira mensagem", icon: MessageSquare, color: "#22d3ee" },
  { id: "cem-msgs", label: "Cem mensagens", desc: "Enviou 100 mensagens", icon: Flame, color: "#fb923c" },
  { id: "impulsionador", label: "Impulsionador", desc: "Impulsionou um servidor", icon: Rocket, color: "#f472b6" },
  { id: "vip", label: "VIP", desc: "Tem plano VIP ativo", icon: Gem, color: "#facc15" },
  { id: "dev", label: "Developer", desc: "É desenvolvedor", icon: Code2, color: "#22d3ee" },
  { id: "owner", label: "Owner", desc: "Dono do Clutch", icon: Crown, color: "#f0f0f0" },
  { id: "social", label: "Social", desc: "Tem 3 ou mais amigos", icon: Users, color: "#4ade80" },
  { id: "seguranca", label: "Segurança", desc: "Ativou 2FA na conta", icon: ShieldCheck, color: "#a78bfa" },
  { id: "pass", label: "Clutch Pass", desc: "Tem Clutch Pass ativo", icon: Zap, color: "#facc15" },
  { id: "veterano", label: "Veterano", desc: "Conta com 30+ dias", icon: Star, color: "#e5e4e2" },
];

/** Conquistas calculadas a partir do estado atual (sem campo extra no usuário) */
export function computeAchievements(u: any, ctx: { msgCount: number; friendCount: number }): Achievement[] {
  const out: Achievement[] = [];
  const has = (id: string) => {
    switch (id) {
      case "primeira-msg": return ctx.msgCount >= 1;
      case "cem-msgs": return ctx.msgCount >= 100;
      case "impulsionador": return (u.boosts?.length ?? 0) > 0;
      case "vip": return !!u.vip || (!!u.vipTier && (!u.vipUntil || u.vipUntil > Date.now()));
      case "dev": return !!u.isDev;
      case "owner": return !!u.isOwner;
      case "social": return ctx.friendCount >= 3;
      case "seguranca": return !!u.twofaEnabled;
      case "pass": return !!u.clutchPassUntil && u.clutchPassUntil > Date.now();
      case "veterano": return u.createdAt ? Date.now() - u.createdAt >= 30 * 86400000 : false;
      default: return false;
    }
  };
  for (const a of ACHIEVEMENTS) if (has(a.id)) out.push(a);
  return out;
}
