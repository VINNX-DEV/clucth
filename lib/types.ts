export type Status = "online" | "idle" | "dnd" | "offline";

export type VipTier = "bronze" | "prata" | "ouro" | "platina" | "diamante" | "obscuro" | "supremo";

export type GiftEntry = {
  id: string;
  giftId: string; // chave de GIFTS em lib/gifts.ts
  fromId: string;
  ts: number;
};

export type AppNotification = {
  id: string;
  userId: string; // destinatário
  kind: "mention" | "everyone" | "gift" | "friend" | "boost" | "vip" | "system";
  title: string;
  body: string;
  channelId?: string;
  serverId?: string;
  ts: number;
  read: boolean;
};

export type UnreadInfo = { count: number; mention: boolean };

export type User = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  color: string;
  password: string;
  status: Status;
  bio: string;
  customStatus: string;
  tags: string[];
  vip: boolean;
  banner: string;
  bannerUrl?: string | null; // imagem/vídeo custom (dataURL)
  avatar: string | null; // imagem ou vídeo (data:video/*)
  gifts?: GiftEntry[];
  accent?: string; // cor do brilho do avatar
  tag?: string; // discriminador público: username#tag
  impulse?: number; // clutch impulse pessoal (moeda de boost)
  boosts?: string[]; // serverIds que o usuário impulsionou
  isOwner?: boolean; // dono do site — acesso total
  isDev?: boolean; // desenvolvedor — painel limitado
  isAdmin?: boolean; // admin — painel de moderação
  isBot?: boolean; // bot account
  createdAt: number;
  // store / economy
  coins?: number;
  loginStreak?: number;
  lastDailyTs?: number;
  vipCoinsUntil?: number;
  decorations?: string[];
  frame?: string | null;
  nameEffect?: string | null;
  vipTier?: VipTier | null;
  vipUntil?: number | null;
  entranceEffect?: string | null; // efeito de entrada (loja)
  profileStyle?: string | null; // estilo de perfil (loja)
  iconEffect?: string | null; // efeito do ícone/avatar (glow, pulse, spin, rainbow)
  blurColor?: string | null; // cor do blur/brilho do perfil
  decoOverlay?: string | null; // GIF/imagem overlay sobre o avatar (decoração)
  bannerPos?: string | null; // posição do banner ex.: "50% 30%"
  bannerScale?: number | null; // escala do banner 1 = normal
  cardStyle?: string | null; // cartão de perfil: classic, neon, premium, minimal, cyber, royal, dark, animated
  dmEffect?: string | null; // pack de efeito da DM/perfil (glitch, lgbtqi, hacker, sad, fogo, chuva, raio)
  clutchPassUntil?: number | null; // Clutch Pass ativo até
  profileFont?: string | null; // fonte especial do perfil (VIP Ouro+)
  profileEffect?: string | null; // efeito visual do perfil (asset)
  nameplate?: string | null; // placa de identificação (asset)
  nameColor?: string | null; // cor/gradiente do nome exibido
  pronouns?: string | null; // pronomes
  twofaVerified?: boolean; // 2FA do owner confirmado
  twofaEnabled?: boolean; // 2FA ativo na conta
  twofaCode?: string | null; // código 2FA do usuário
  activeTag?: string | null; // serverId da tag de clã equipada (global — aparece em qualquer servidor)
  layout?: "pc" | null; // layout fixo (PC)
  privacyFriendRequests?: "everyone" | "none";
  privacyDms?: "everyone" | "friends" | "none";
  privacyShowActivity?: boolean;
};

export type Role = {
  id: string;
  name: string;
  color: string;
  permissions: string[]; // ex: "kick", "ban", "manageChannels", "manageRoles", "manageServer", "mentionEveryone"
  emoji?: string; // figurinha do cargo (desbloqueia no nível 3 do servidor)
  badgeImage?: string; // imagem da insígnia (dataURL)
  hierarchy?: number; // posição na hierarquia (maior = mais alto)
};

export type Invite = {
  code: string;
  createdBy: string;
  uses: number;
  maxUses: number | null;
  expiresAt?: number | null;
  createdAt: number;
};

export type AuditEntry = {
  id: string;
  actorId: string;
  action: string;
  detail: string;
  ts: number;
};

export type ServerEvent = {
  id: string;
  name: string;
  description: string;
  datetime: string; // ISO local
  location: string;
  going: string[];
};

export type CustomEmoji = {
  id: string;
  serverId: string | null; // null = global do usuário
  name: string;
  url: string; // dataURL
};

export type Server = {
  id: string;
  name: string;
  icon: string;
  description: string;
  banner: string;
  background?: string; // chave de BACKGROUNDS
  logo?: string | null; // dataURL do logo do servidor
  ownerId: string;
  memberIds: string[];
  bannedIds: string[];
  channelIds: string[];
  roles: Role[];
  memberRoles: Record<string, string[]>; // userId -> roleIds
  nicknames?: Record<string, string>; // userId -> apelido no servidor
  invites: Invite[];
  public: boolean;
  level?: number; // 0-3 — define limite de emojis e impulse máximo
  impulse?: number; // clutch impulse (boosts) do servidor — progresso pro próximo nível
  tag?: string; // tag de clã (máx 5 chars) — desbloqueia no nível 2
  tagColor?: string; // cor da tag
  tagEmoji?: string; // emoji da tag
  categories?: Category[]; // categorias de canais
  welcomeMessage?: string; // mensagem de boas-vindas
  rules?: string; // regras da comunidade
  moderation?: { bannedWords?: string[]; blockLinks?: boolean; antiSpam?: boolean; antiMentionSpam?: boolean };
  timeouts?: Record<string, number>; // userId -> expiresAt
  punishments?: Punishment[]; // histórico de punições
  events: ServerEvent[];
  audit: AuditEntry[];
  createdAt: number;
};

export type Channel = {
  id: string;
  serverId: string;
  name: string;
  type: "text" | "voice" | "forum" | "announcement" | "media" | "stage";
  topic: string;
  createdAt: number;
  private?: boolean; // canal privado — só cargos permitidos (ou dono) veem
  allowedRoleIds?: string[]; // cargos com acesso quando private = true
  categoryId?: string | null; // categoria do canal
  position?: number; // ordem dentro da categoria
  slowmode?: number; // segundos entre mensagens (0 = desligado)
  icon?: string; // emoji do canal
  locked?: boolean; // canal trancado (só quem tem manageChannels escreve)
};

export type Category = {
  id: string;
  serverId: string;
  name: string;
  position: number;
  collapsed?: boolean;
};

export type DmChannel = {
  id: string;
  memberIds: string[]; // inclui o eu
  name: string | null; // null = DM 1:1
  createdAt: number;
};

export type Attachment = {
  id: string;
  name: string;
  url: string; // dataURL
  mime: string;
  size: number;
};

export type Reaction = {
  emoji: string;
  userIds: string[];
};

export type Poll = {
  question: string;
  options: { id: string; text: string; votes: string[] }[];
};

export type EmbedField = { name: string; value: string; inline?: boolean };
export type MessageEmbed = {
  title?: string;
  description?: string;
  url?: string;
  color?: string; // hex
  image?: string;
  thumbnail?: string;
  author?: { name: string; iconUrl?: string; url?: string };
  footer?: { text: string; iconUrl?: string };
  fields?: EmbedField[];
  timestamp?: number;
};

export type MessageButton = {
  type: "button";
  style?: "primary" | "secondary" | "success" | "danger" | "link";
  label: string;
  customId?: string;
  url?: string;
  emoji?: string;
  disabled?: boolean;
};

export type MessageComponentRow = {
  type: "action_row";
  components: MessageButton[];
};

export type Message = {
  id: string;
  channelId: string; // channel.id ou dm.id
  authorId: string;
  content: string;
  ts: number;
  edited?: boolean;
  replyTo?: string; // message id
  reactions: Reaction[];
  attachments: Attachment[];
  pinned?: boolean;
  system?: boolean;
  readBy?: string[]; // ids de quem já leu (read receipts)
  poll?: Poll; // enquete
  forwardedFrom?: string; // id da mensagem original encaminhada
  embeds?: MessageEmbed[];
  components?: MessageComponentRow[];
};

export type Punishment = {
  id: string;
  userId: string;
  modId: string;
  type: "warn" | "timeout" | "kick" | "ban";
  reason: string;
  ts: number;
  durationMs?: number;
  expiresAt?: number;
};

export type FriendRequest = {
  id: string;
  fromId: string;
  toId: string;
  ts: number;
};

export type UserSettings = {
  compact: boolean;
  notifications: boolean;
  sounds: boolean;
  spellcheck: boolean;
  micSensitivity: number; // 0.5 - 2.0 (ganho do microfone)
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
  voiceSound?: string; // som personalizado da chamada (default, neon, bell, retro, none)
  devMode?: boolean;
  layout?: "default" | "compact";
  presenceMode?: "auto" | "manual";
};

export type BotCommand = {
  id: string;
  botId: string;
  name: string;        // ex: ticket
  description: string; // curta
  usage?: string;      // ex: /ticket [motivo]
};
