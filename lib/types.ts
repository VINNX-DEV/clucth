export type Status = "online" | "idle" | "dnd" | "offline";

export type GiftEntry = {
  id: string;
  giftId: string; // chave de GIFTS em lib/gifts.ts
  fromId: string;
  ts: number;
};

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
  isBot?: boolean; // bot da API — age via token, sem senha
  botOwnerId?: string; // usuário que criou o bot
  botPerms?: string[]; // permissões do cargo próprio do bot (por servidor)
  coins?: number; // clutch coins — moeda local da loja
  lastDailyTs?: number; // último resgate diário de coins
  vipCoinsUntil?: number; // VIP comprado com coins (timestamp)
  decorations?: string[]; // ids de decorações compradas na loja
  frame?: string; // moldura de perfil equipada
  nameEffect?: string; // efeito de nome equipado
  loginStreak?: number; // dias consecutivos de login
  lastLoginDay?: string; // YYYY-MM-DD do último login
  createdAt: number;
};

export type Role = {
  id: string;
  name: string;
  color: string;
  emoji?: string; // emoji personalizado ao lado do nome (nível 3+)
  permissions: string[]; // ex: "kick", "ban", "manageChannels", "manageRoles", "manageServer", "mentionEveryone"
};

export type Invite = {
  code: string;
  createdBy: string;
  uses: number;
  maxUses: number | null;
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
  invites: Invite[];
  public: boolean;
  level?: number; // 0-3 — define limite de emojis e impulse máximo
  impulse?: number; // clutch impulse (boosts) do servidor — progresso pro próximo nível
  tag?: string; // tag de clã (máx 5 chars) — desbloqueia no nível 2
  events: ServerEvent[];
  audit: AuditEntry[];
  createdAt: number;
};

export type Channel = {
  id: string;
  serverId: string;
  name: string;
  type: "text" | "voice" | "forum" | "announcement" | "stage";
  topic: string;
  createdAt: number;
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
  mentions?: string[]; // userIds mencionados com @nome
  everyone?: boolean; // mencionou @everyone / @all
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
  devMode?: boolean; // portal do desenvolvedor desbloqueado
  layout?: "pc" | "ios" | "android"; // layout escolhido pós-login
};
