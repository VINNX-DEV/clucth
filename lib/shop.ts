/** Loja de Clutch Coins — VIP, decorações de perfil e templates de servidor */

export type ShopItem = {
  id: string;
  name: string;
  desc: string;
  cost: number;
  icon: string;
  kind: "vip" | "template" | "decoration" | "entrance" | "profile";
  vipDays?: number;
  templateId?: string;
  frame?: boolean; // true = equipa como moldura de avatar
  nameEffect?: boolean; // true = equipa como efeito de nome
  entranceId?: string; // efeito de entrada (User.entranceEffect)
  profileStyleId?: string; // estilo de perfil (User.profileStyle)
};

export const DAILY_COINS = 50;
export const DAILY_COOLDOWN_MS = 20 * 60 * 60 * 1000; // ~20h entre resgates

export const LOGIN_STREAK_BONUS = "Bônus diário de login: 50 + 25 por dia de sequência (máx. 300 coins)";

export const SHOP_ITEMS: ShopItem[] = [
  /* ---------- VIP (estilo Nitro) ---------- */
  {
    id: "vip-1d",
    name: "VIP 24 horas",
    desc: "Tag VIP, cor de nome, até 2 impulsos e prioridade na fila de voz.",
    cost: 300,
    icon: "⚡",
    kind: "vip",
    vipDays: 1,
  },
  {
    id: "vip-3d",
    name: "VIP 3 dias",
    desc: "Tudo do VIP 24h por 3 dias — o equilíbrio perfeito.",
    cost: 750,
    icon: "🔥",
    kind: "vip",
    vipDays: 3,
  },
  {
    id: "vip-5d",
    name: "VIP 5 dias",
    desc: "Uma semana quase inteira de vantagens VIP — melhor valor.",
    cost: 1100,
    icon: "👑",
    kind: "vip",
    vipDays: 5,
  },

  /* ---------- Decorações de perfil ---------- */
  {
    id: "frame-neon",
    name: "Moldura Neon",
    desc: "Anel de energia ao redor do seu avatar.",
    cost: 200,
    icon: "💜",
    kind: "decoration",
    frame: true,
  },
  {
    id: "frame-gold",
    name: "Moldura Dourada",
    desc: "Anel dourado de clã — visual de líder.",
    cost: 600,
    icon: "🟡",
    kind: "decoration",
    frame: true,
  },
  {
    id: "frame-ember",
    name: "Moldura de Brasa",
    desc: "Anel incandescente que pulsa no perfil.",
    cost: 450,
    icon: "🔥",
    kind: "decoration",
    frame: true,
  },
  {
    id: "name-chroma",
    name: "Nome Cromo",
    desc: "Seu nome ganha um brilho arco-íris animado.",
    cost: 800,
    icon: "🌈",
    kind: "decoration",
    nameEffect: true,
  },

  /* ---------- Templates de servidor ---------- */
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
  /* ---------- efeitos de entrada ---------- */
  { id: "entrada-neon", name: "Entrada Neon", desc: "Brilho ciano ao entrar no canal.", cost: 400, icon: "✨", kind: "entrance", entranceId: "neon" },
  { id: "entrada-fogo", name: "Entrada em Chamas", desc: "Faíscas laranjas ao entrar.", cost: 600, icon: "🔥", kind: "entrance", entranceId: "fogo" },
  { id: "entrada-gelo", name: "Entrada Gélida", desc: "Cristais de gelo ao entrar.", cost: 600, icon: "❄️", kind: "entrance", entranceId: "gelo" },
  { id: "entrada-trovao", name: "Entrada Trovão", desc: "Raio roxo ao entrar.", cost: 900, icon: "⚡", kind: "entrance", entranceId: "trovao" },
  /* ---------- estilos de perfil ---------- */
  { id: "perfil-cyber", name: "Perfil Cyber", desc: "Borda e fundo cyberpunk no perfil.", cost: 500, icon: "🌆", kind: "profile", profileStyleId: "cyber" },
  { id: "perfil-royal", name: "Perfil Royal", desc: "Dourado e vinho no perfil.", cost: 800, icon: "👑", kind: "profile", profileStyleId: "royal" },
  { id: "perfil-void", name: "Perfil Void", desc: "Preto absoluto com estrelas.", cost: 800, icon: "🌌", kind: "profile", profileStyleId: "void" },
];

/** Visual das decorações — usado na loja, no avatar e no perfil */
export const DECORATIONS: Record<
  string,
  { label: string; kind: "frame" | "name"; gradient: string; glow: string }
> = {
  "frame-neon": { label: "Moldura Neon", kind: "frame", gradient: "linear-gradient(135deg,#a78bfa,#22d3ee)", glow: "#a78bfa" },
  "frame-gold": { label: "Moldura Dourada", kind: "frame", gradient: "linear-gradient(135deg,#ffd700,#f59e0b)", glow: "#ffd700" },
  "frame-ember": { label: "Moldura de Brasa", kind: "frame", gradient: "linear-gradient(135deg,#f87171,#fb923c)", glow: "#f87171" },
  "name-chroma": { label: "Nome Cromo", kind: "name", gradient: "linear-gradient(90deg,#f87171,#facc15,#4ade80,#22d3ee,#a78bfa,#f472b6)", glow: "#f472b6" },
};

export type ServerTemplate = {
  id: string;
  name: string;
  description: string;
  roles: { name: string; color: string; emoji?: string; permissions: string[] }[];
  channels: { name: string; type: "text" | "voice" | "announcement" | "stage" | "forum"; topic: string }[];
};

const ADMIN_PERMS = ["administrator", "manageServer", "manageChannels", "manageRoles", "kick", "ban", "manageMessages", "mentionEveryone"];

export const SERVER_TEMPLATES: Record<string, ServerTemplate> = {
  clan: {
    id: "clan",
    name: "Clã",
    description: "Servidor de clã com hierarquia militar",
    roles: [
      { name: "Líder", color: "#ffd700", emoji: "👑", permissions: ADMIN_PERMS },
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
      { name: "Admin", color: "#ff4444", emoji: "🛡️", permissions: ADMIN_PERMS },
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
      { name: "Dono", color: "#ffd700", emoji: "🎮", permissions: ADMIN_PERMS },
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
