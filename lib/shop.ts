/** Loja de Clutch Coins — itens compráveis e templates de servidor */

export type ShopItem = {
  id: string;
  name: string;
  desc: string;
  cost: number;
  icon: string;
  kind: "vip" | "template";
  vipDays?: number;
  templateId?: string;
};

export const DAILY_COINS = 50;
export const DAILY_COOLDOWN_MS = 20 * 60 * 60 * 1000; // ~20h entre resgates

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: "vip-1d",
    name: "VIP 24 horas",
    desc: "Tag VIP no perfil, cor de nome e até 2 impulsos de servidor.",
    cost: 300,
    icon: "⚡",
    kind: "vip",
    vipDays: 1,
  },
  {
    id: "vip-7d",
    name: "VIP 7 dias",
    desc: "Uma semana de vantagens VIP — melhor custo-benefício.",
    cost: 1500,
    icon: "👑",
    kind: "vip",
    vipDays: 7,
  },
  {
    id: "tpl-clan",
    name: "Template Clã",
    desc: "Servidor pronto: cargos hierárquicos, canais de texto/voz e regras.",
    cost: 100,
    icon: "🛡️",
    kind: "template",
    templateId: "clan",
  },
  {
    id: "tpl-community",
    name: "Template Comunidade",
    desc: "Servidor pronto: avisos, geral, mídia, voz e eventos.",
    cost: 100,
    icon: "🌐",
    kind: "template",
    templateId: "community",
  },
  {
    id: "tpl-gaming",
    name: "Template Gamer",
    desc: "Servidor pronto: lobbies de voz, clips, setup e ranked.",
    cost: 150,
    icon: "🎮",
    kind: "template",
    templateId: "gaming",
  },
];

export type ServerTemplate = {
  id: string;
  name: string;
  description: string;
  roles: { name: string; color: string; emoji?: string; permissions: string[] }[];
  channels: { name: string; type: "text" | "voice" | "announcement" | "stage" | "forum"; topic: string }[];
};

export const SERVER_TEMPLATES: Record<string, ServerTemplate> = {
  clan: {
    id: "clan",
    name: "Clã",
    description: "Servidor de clã com hierarquia militar",
    roles: [
      { name: "Líder", color: "#ffd700", emoji: "👑", permissions: ["manageServer", "manageChannels", "manageRoles", "kick", "ban", "manageMessages", "mentionEveryone"] },
      { name: "Oficial", color: "#c0c0c0", emoji: "🎖️", permissions: ["kick", "manageMessages"] },
      { name: "Membro", color: "#5865f2", permissions: [] },
    ],
    channels: [
      { name: "regras", type: "announcement", topic: "Regras do clã — obrigatório ler" },
      { name: "geral", type: "text", topic: "Conversa geral do clã" },
      { name: "estratégia", type: "text", topic: "Planos e táticas" },
      { name: "mídia", type: "forum", topic: "Clips, setups e prints" },
      { name: "Voz 1", type: "voice", topic: "Canal de voz" },
      { name: "Voz 2", type: "voice", topic: "Canal de voz" },
    ],
  },
  community: {
    id: "community",
    name: "Comunidade",
    description: "Servidor de comunidade com avisos e eventos",
    roles: [
      { name: "Admin", color: "#ff4444", emoji: "🛡️", permissions: ["manageServer", "manageChannels", "manageRoles", "kick", "ban", "manageMessages", "mentionEveryone"] },
      { name: "Mod", color: "#57f287", emoji: "🔨", permissions: ["kick", "manageMessages"] },
      { name: "Membro", color: "#5865f2", permissions: [] },
      { name: "Novo", color: "#99aab5", permissions: [] },
    ],
    channels: [
      { name: "avisos", type: "announcement", topic: "Avisos oficiais da comunidade" },
      { name: "geral", type: "text", topic: "Conversa geral" },
      { name: "introduções", type: "text", topic: "Apresente-se para a comunidade" },
      { name: "eventos", type: "forum", topic: "Eventos e enquetes" },
      { name: "música", type: "voice", topic: "Escuta junto" },
      { name: "voz-geral", type: "voice", topic: "Conversa de voz" },
    ],
  },
  gaming: {
    id: "gaming",
    name: "Gamer",
    description: "Servidor gamer com lobbies e clipes",
    roles: [
      { name: "Dono", color: "#ffd700", emoji: "🎮", permissions: ["manageServer", "manageChannels", "manageRoles", "kick", "ban", "manageMessages", "mentionEveryone"] },
      { name: "Staff", color: "#eb459e", permissions: ["kick", "manageMessages"] },
      { name: "Jogador", color: "#5865f2", permissions: [] },
    ],
    channels: [
      { name: "avisos", type: "announcement", topic: "Novidades e patches" },
      { name: "geral", type: "text", topic: "Conversa geral" },
      { name: "clips", type: "forum", topic: "Melhores momentos" },
      { name: "lobby-1", type: "voice", topic: "Lobby de jogo" },
      { name: "lobby-2", type: "voice", topic: "Lobby de jogo" },
      { name: "watch-party", type: "stage", topic: "Transmissões ao vivo" },
    ],
  },
};
