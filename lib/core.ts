// @ts-nocheck — núcleo compartilhado app/server; tipos do store vivem em types.ts
import type {
  Attachment,
  AuditEntry,
  BotCommand,
  Channel,
  CustomEmoji,
  DmChannel,
  FriendRequest,
  Invite,
  Message,
  Role,
  Server,
  ServerEvent,
  User,
  UserSettings,
  AppNotification,
  UnreadInfo,
  VipTier,
  Category,
  Punishment,
} from "./types";
import { SERVER_LEVELS, levelInfo } from "./levels.ts";
import { giftMetaById } from "./giftMeta.ts";
import { VIP_TIERS, canUseAnimatedGifts } from "./vip.ts";
import { SHOP_ITEMS } from "./shop.ts";

export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// anti-spam por usuário: timestamps das mensagens recentes (5s)
const spamBuckets = new Map<string, number[]>();
// slowmode: último envio por usuário/canal
const slowModeLast = new Map<string, number>();

const PALETTE = [
  "#e8e8e8", "#b0b0b0", "#d4d4d4", "#8a8a8a",
  "#cfcfcf", "#9a9a9a", "#e0e0e0", "#787878",
  "#f87171", "#fb923c", "#facc15", "#4ade80",
  "#22d3ee", "#60a5fa", "#a78bfa", "#f472b6",
];
export const pickColor = () => PALETTE[Math.floor(Math.random() * PALETTE.length)];

/* ID público: username#tag — tag derivada de username+createdAt */
const makeTag = (username: string, createdAt: number) => {
  let h = 0;
  const s = `${username}:${createdAt}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(-4).toUpperCase();
};
export const publicId = (u: User) => `${u.username}#${u.tag ?? "0000"}`;
export const pickIcon = () =>
  ["◆", "▲", "●", "■", "⬡", "✦", "◈", "⚡", "☄", "⌬"][Math.floor(Math.random() * 10)];

export const BOOST_COST = 10; // impulse pessoal por boost
export const IMPULSE_PER_MSG = 5;
const IMPULSE_CAP = 999;

const BANNER_KEYS = ["void", "chrome", "steel", "smoke", "graphite", "platinum", "crimson", "royal", "ocean", "forest", "amber", "rose", "neon", "sunset", "aurora", "candy", "toxic", "ember", "arctic", "synthwave"];
export const pickBanner = () => BANNER_KEYS[Math.floor(Math.random() * BANNER_KEYS.length)];

export const REPLY_PHRASES = [
  "isso aí 🔥",
  "bora",
  "kkkkkk",
  "fato",
  "concordo demais",
  "manda mais detalhes",
  "top, anota aí",
  "hmm, deixa eu pensar",
  "suave!",
  "pode crer ⚡",
];

export type State = {
  hydrated: boolean;
  users: User[];
  servers: Server[];
  channels: Channel[];
  dms: DmChannel[];
  messages: Record<string, Message[]>;
  sessionId: string | null;
  friends: Record<string, string[]>; // userId -> friendIds
  friendRequests: FriendRequest[];
  blockedIds: Record<string, string[]>; // userId -> blockedIds
  customEmojis: CustomEmoji[];
  botCommands: BotCommand[];
  settings: UserSettings;
  mutedIds: Record<string, string[]>; // userId -> channelIds silenciados
  pendingResets: Record<string, { token: string; expires: number }>; // userId -> reset
  notifications: AppNotification[];
  unread: Record<string, Record<string, UnreadInfo>>; // userId -> channelId -> { count, mention }
  boostFx: { id: string; username: string; serverName: string; previousLevel: number; newLevel: number } | null;
  voicePresence: Record<string, { userId: string; live: boolean; muted?: boolean; deafened?: boolean }[]>; // channelId -> membros na call
  voiceStates: Record<string, { muted?: boolean; deafened?: boolean }>; // userId -> estado de voz
  setVoicePresence: (channelId: string, members: { userId: string; live: boolean; muted?: boolean; deafened?: boolean }[]) => void;
  setVoicePresenceAll: (rooms: Record<string, { userId: string; live: boolean; muted?: boolean; deafened?: boolean }[]>) => void;
  setMyVoiceState: (muted: boolean, deafened: boolean) => void;

  // auth
  register: (username: string, displayName: string, password: string, email: string) => string | null;
  login: (username: string, password: string) => string | null;
  logout: () => void;
  changePassword: (oldPw: string, newPw: string) => string | null;
  deleteAccount: () => void;
  requestPasswordReset: (idOrEmail: string) => { ok: boolean; link?: string; email?: string };
  resetPassword: (token: string, newPw: string) => string | null;
  updateProfile: (patch: Partial<User>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;

  // economy / store
  claimDailyCoins: () => string | null;
  buyItem: (itemId: string) => string | null;

  // dev / bots
  listBots: () => any[];
  createBot: (username: string, displayName: string) => string | null;
  regenBotToken: (botId: string) => string | null;
  deleteBot: (botId: string) => void;
  addBotToServer: (botId: string, serverId: string) => string | null;
  removeBotFromServer: (botId: string, serverId: string) => void;

  // amigos
  sendFriendRequest: (username: string) => string | null;
  acceptRequest: (id: string) => void;
  declineRequest: (id: string) => void;
  cancelRequest: (id: string) => void;
  removeFriend: (userId: string) => void;
  blockUser: (userId: string) => void;
  unblockUser: (userId: string) => void;
  sendGift: (toId: string, giftId: string) => string | null;

  // dms
  openDm: (userId: string) => string;
  createGroupDm: (name: string, memberIds: string[]) => string;

  // mensagens
  sendMessage: (channelId: string, content: string, opts?: { replyTo?: string; attachments?: Attachment[]; embeds?: Message["embeds"]; components?: Message["components"] }) => void;
  editMessage: (id: string, content: string) => void;
  deleteMessage: (id: string) => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  togglePin: (messageId: string) => void;
  toggleMute: (channelId: string) => void;

  // servidores
  createServer: (name: string, opts?: { public?: boolean; banner?: string; background?: string; description?: string; logo?: string | null }) => string;
  deleteServer: (id: string) => void;
  updateServer: (id: string, patch: Partial<Server>) => void;
  transferOwnership: (serverId: string, newOwnerId: string) => string | null;
  joinByCode: (code: string) => string | null;
  joinPublic: (id: string) => void;
  leaveServer: (id: string) => void;
  createChannel: (serverId: string, name: string, type?: "text" | "voice" | "forum" | "announcement" | "media" | "stage", categoryId?: string | null) => string;
  updateChannel: (id: string, patch: Partial<Channel>) => void;
  deleteChannel: (id: string) => void;
  createCategory: (serverId: string, name: string) => string | null;
  updateCategory: (serverId: string, categoryId: string, patch: Partial<Category>) => void;
  deleteCategory: (serverId: string, categoryId: string) => void;
  moveChannel: (channelId: string, dir: -1 | 1) => void;
  createInvite: (serverId: string, customCode?: string, opts?: { maxUses?: number | null; expiresAt?: number | null }) => string;
  revokeInvite: (serverId: string, code: string) => void;
  kickMember: (serverId: string, userId: string) => void;
  banMember: (serverId: string, userId: string) => void;
  unbanMember: (serverId: string, userId: string) => void;
  createRole: (serverId: string, name: string, color: string, permissions?: string[]) => void;
  deleteRole: (serverId: string, roleId: string) => void;
  toggleMemberRole: (serverId: string, userId: string, roleId: string) => void;
  setServerNickname: (serverId: string, userId: string, nick: string) => string | null;
  setRoleBadge: (serverId: string, roleId: string, badgeImage: string | null) => string | null;
  setRoleEmoji: (serverId: string, roleId: string, emoji: string) => string | null;
  createEvent: (serverId: string, ev: Omit<ServerEvent, "id" | "going">) => void;
  deleteEvent: (serverId: string, eventId: string) => void;
  toggleEventGoing: (serverId: string, eventId: string) => void;
  addEmoji: (name: string, url: string, serverId?: string) => string | null;
  deleteEmoji: (id: string) => void;
  registerCommands: (botId: string, commands: { name: string; description: string; usage?: string }[]) => string | null;
  clearBotCommands: (botId: string) => void;
  adminSetFlag: (targetId: string, flag: "isOwner" | "isDev" | "isAdmin" | "vip", value: boolean) => string | null;
  boostServer: (serverId: string) => string | null;
  setServerTag: (serverId: string, tag: string, color?: string, emoji?: string) => string | null;
  toggleServerTag: (serverId: string) => string | null;
  adminSetServerLevel: (serverId: string, level: number) => string | null;
  adminAdjustImpulse: (serverId: string, delta: number) => string | null;
  adminDeleteServer: (serverId: string) => string | null;
  adminDeleteUser: (targetId: string) => string | null;
  adminGiveVip: (targetId: string, tier: VipTier, days: number) => string | null;
  adminGiveCoins: (targetId: string, amount: number) => string | null;
  adminGiveImpulse: (targetId: string, amount: number) => string | null;
  markRead: (channelId: string) => void;
  markMessagesRead: (channelId: string) => void;
  createPoll: (channelId: string, question: string, options: string[]) => string | null;
  votePoll: (messageId: string, optionId: string) => void;
  forwardMessage: (messageId: string, targetChannelId: string) => string | null;
  timeoutMember: (serverId: string, userId: string, minutes: number, reason: string) => string | null;
  warnMember: (serverId: string, userId: string, reason: string) => string | null;
  clearMessages: (channelId: string, count: number) => string | null;
  setModeration: (serverId: string, patch: Partial<NonNullable<Server["moderation"]>>) => string | null;
  markNotificationsRead: () => void;
  clearBoostFx: () => void;
  verifyTwofa: (username: string) => string | null;
  enableTwofa: (code: string) => string | null;
  disableTwofa: () => void;
  verifyTwofaCode: (username: string, code: string) => string | null;
  requestTwofaReset: (email: string) => { ok: boolean; link?: string };
  resetTwofa: (token: string) => string | null;
  logAudit: (serverId: string, actorId: string, action: string, detail: string) => void;
  setHydrated: () => void;
};

/* ---------- helpers ---------- */

export function memberRoleIds(server: Server, userId: string): string[] {
  return userId === server.ownerId ? ["__owner__"] : server.memberRoles[userId] ?? [];
}

export function hasPerm(server: Server | undefined, userId: string | null, perm: string): boolean {
  if (!server || !userId) return false;
  if (server.ownerId === userId) return true;
  const ids = memberRoleIds(server, userId);
  return server.roles.some((r) => ids.includes(r.id) && r.permissions.includes(perm));
}

export function canModerate(server: Server, userId: string): boolean {
  return hasPerm(server, userId, "kick") || hasPerm(server, userId, "ban") || server.ownerId === userId;
}

const PERMISSION_PRESETS: Record<string, string[]> = {
  ADMIN: ["kick", "ban", "manageChannels", "manageRoles", "manageServer", "mentionEveryone", "manageMessages"],
  MOD: ["kick", "manageMessages", "mentionEveryone"],
  MEMBRO: [],
};

/* ---------- seed ---------- */

const seedIfNeeded = (set: any, get: any) => {
  if (get().users.length > 0) return;

  const u = (
    id: string, username: string, displayName: string, color: string, password: string,
    status: User["status"], bio: string, customStatus: string, tags: string[], vip: boolean,
    banner: string, email: string, extra?: Partial<User>
  ): User => {
    const createdAt = Date.now() - 86400000 * 30;
    return {
      id, username, displayName, email, color, password, status, bio, customStatus,
      tags, vip, banner, bannerUrl: null, avatar: null, gifts: [], accent: "#e8e8e8",
      impulse: 100, boosts: [],
      tag: makeTag(username, createdAt), createdAt, ...extra,
    };
  };

  const users: User[] = [
    u("u-nova", "nova", "Nova", "#e8e8e8", "1234", "online", "exploradora de sistemas // fundadora do NEXUS", "transmitindo", ["FUNDADORA", "DEV"], true, "arctic", "nova@clutch.gg"),
    u("u-glitch", "glitch", "Glitch", "#d4d4d4", "1234", "idle", "não é um bug, é feature", "", ["HACKER", "MEMES"], true, "synthwave", "glitch@clutch.gg"),
    u("u-volt", "volt", "Volt", "#cfcfcf", "1234", "online", "corrente alternada // eletrônica", "no grind", ["ELETRÔNICA"], false, "toxic", "volt@clutch.gg"),
    u("u-nyx", "nyx", "Nyx", "#b0b0b0", "1234", "dnd", "sonhos em alta frequência", "foco total", ["ARTISTA", "VIP+"], true, "royal", "nyx@clutch.gg"),
    u("u-orion", "orion", "Orion", "#9a9a9a", "1234", "online", "caçador de bugs", "", ["QA"], false, "ember", "orion@clutch.gg"),
    u("u-clutchbot", "clutchbot", "ClutchBot", "#e8e8e8", "bot1234", "online", "robô oficial do Clutch — comandos com !", "sempre online", ["BOT", "OFICIAL"], false, "void", "bot@clutch.dev", { isDev: true }),
    u("blackzx0000", "blackzx", "00 - clutch", "#f0f0f0", "blackzxdev", "online", "dono do Clutch — acesso total", "supremo", ["OWNER"], true, "synthwave", "digetto02157@gmail.com", { isOwner: true, isDev: true, vip: true, vipTier: "supremo", tag: "0000", twofaVerified: false }),
  ];

  const channels: Channel[] = [
    { id: "c-geral", serverId: "s-nexus", name: "geral", type: "text", topic: "chat principal do NEXUS", createdAt: Date.now() - 86400000 },
    { id: "c-dev", serverId: "s-nexus", name: "dev-talk", type: "text", topic: "código, bugs e café", createdAt: Date.now() - 86400000 },
    { id: "c-memes", serverId: "s-nexus", name: "memes", type: "text", topic: "só coisa boa", createdAt: Date.now() - 43200000 },
    { id: "c-voz", serverId: "s-nexus", name: "sala-de-voz", type: "voice", topic: "", createdAt: Date.now() - 43200000 },
    { id: "c-anuncios", serverId: "s-nexus", name: "anuncios", type: "forum", topic: "posts da comunidade", createdAt: Date.now() - 40000000 },
    { id: "c-lounge", serverId: "s-orbita", name: "lounge", type: "text", topic: "", createdAt: Date.now() - 3600000 },
    { id: "c-pv-geral", serverId: "s-patrol", name: "geral", type: "text", topic: "patrulha espacial", createdAt: Date.now() - 50000000 },
    { id: "c-pv-den", serverId: "s-den", name: "pixel-art", type: "text", topic: "mostre suas artes", createdAt: Date.now() - 70000000 },
  ];

  const nexusRoles: Role[] = [
    { id: "r-admin", name: "ADMIN", color: "#d4d4d4", permissions: PERMISSION_PRESETS.ADMIN },
    { id: "r-mod", name: "MOD", color: "#b0b0b0", permissions: PERMISSION_PRESETS.MOD },
    { id: "r-membro", name: "MEMBRO", color: "#e8e8e8", permissions: [] },
  ];

  const server = (
    id: string, name: string, icon: string, ownerId: string, memberIds: string[],
    channelIds: string[], extra: Partial<Server> = {}
  ): Server => ({
    id, name, icon, ownerId, memberIds, channelIds,
    description: "", banner: "void", bannedIds: [], roles: [], memberRoles: {},
    invites: [], public: false, events: [], audit: [], createdAt: Date.now() - 86400000,
    ...extra,
  });

  const servers: Server[] = [
    server("s-nexus", "NEXUS", "⬡", "u-nova", ["u-nova", "u-glitch", "u-volt", "u-nyx", "u-orion"], ["c-geral", "c-dev", "c-memes", "c-voz", "c-anuncios"], {
      description: "A base neon do Clutch. Regras: seja maneiro.",
      roles: nexusRoles,
      memberRoles: { "u-glitch": ["r-admin"], "u-nyx": ["r-mod"], "u-volt": ["r-membro"], "u-orion": ["r-membro"] },
      public: true,
      events: [
        { id: "ev-1", name: "Noite de jogos", description: "fumaça, música e ranked", datetime: new Date(Date.now() + 86400000 * 2).toISOString(), location: "sala-de-voz", going: ["u-glitch", "u-volt"] },
      ],
      audit: [
        { id: uid(), actorId: "u-nova", action: "CREATE_SERVER", detail: "criou o servidor NEXUS", ts: Date.now() - 86400000 },
      ],
      invites: [{ code: "NEXUS2026", createdBy: "u-nova", uses: 3, maxUses: null, createdAt: Date.now() - 80000000 }],
    }),
    server("s-orbita", "ÓRBITA", "◈", "u-glitch", ["u-glitch", "u-volt", "u-nyx"], ["c-lounge"], {
      roles: [{ id: "r-orbita-mod", name: "MOD", color: "#e8e8e8", permissions: PERMISSION_PRESETS.MOD }],
      memberRoles: { "u-nyx": ["r-orbita-mod"] },
    }),
    server("s-patrol", "VOID PATROL", "☄", "u-orion", ["u-orion", "u-volt"], ["c-pv-geral"], {
      description: "Servidor público de sci-fi e games.", public: true,
    }),
    server("s-den", "PIXEL DEN", "✦", "u-nyx", ["u-nyx", "u-glitch"], ["c-pv-den"], {
      description: "Arte pixel e design.", public: true,
    }),
  ];

  const m = (
    channelId: string, authorId: string, content: string, ts: number,
    extra: Partial<Message> = {}
  ): Message => ({
    id: uid(), channelId, authorId, content, ts,
    reactions: [], attachments: [], ...extra,
  });

  const messages: Record<string, Message[]> = {
    "c-geral": [
      m("c-geral", "u-nova", "bem-vindos ao NEXUS ⚡ clutch 3.0 — DMs, amigos, convites, cargos e muito mais", Date.now() - 300000),
      m("c-geral", "u-glitch", "agora tem sistema de amigos de verdade, tenta me adicionar", Date.now() - 240000),
      m("c-geral", "u-volt", "e descoberta de servidores — entra no VOID PATROL pelo código ou pelo explorador 🧭", Date.now() - 120000),
      m("c-geral", "u-nyx", "meu perfil tá todo customizado, banner synthwave + tag VIP+ ✨", Date.now() - 60000),
      m("c-geral", "u-orion", "alguém pra testar o sistema de denúncias?", Date.now() - 30000),
    ],
    "c-dev": [
      m("c-dev", "u-glitch", "next 16 + tailwind 4 + zustand persist, stack insana", Date.now() - 200000),
      m("c-dev", "u-nova", "mensagens agora têm reações, respostas, pins e edição", Date.now() - 100000),
    ],
    "c-memes": [
      m("c-memes", "u-volt", "postem os memes de programação ⚡", Date.now() - 60000),
    ],
    "c-lounge": [
      m("c-lounge", "u-glitch", "canal de descanso do ÓRBITA", Date.now() - 1800000),
    ],
    "c-pv-geral": [
      m("c-pv-geral", "u-orion", "patrulha espacial ativa — apresentem-se", Date.now() - 400000),
      m("c-pv-geral", "u-volt", "volt na área, trouxe café ☕", Date.now() - 200000),
    ],
    "c-pv-den": [
      m("c-pv-den", "u-nyx", "postem pixel art! 🖌️", Date.now() - 300000),
    ],
    "dm-nova-volt": [
      m("dm-nova-volt", "u-volt", "nova! bora testar o chat direto?", Date.now() - 90000),
      m("dm-nova-volt", "u-nova", "bora sim,", Date.now() - 80000),
    ],
  };

  const dms: DmChannel[] = [
    { id: "dm-nova-volt", memberIds: ["u-nova", "u-volt"], name: null, createdAt: Date.now() - 90000 },
  ];

  const customEmojis: CustomEmoji[] = [
    {
      id: "e-neon",
      serverId: "s-nexus",
      name: "neon",
      url: "data:image/svg+xml," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M18 2 6 18h8l-2 12 14-18h-8l2-10z" fill="#e8e8e8" stroke="#b0b0b0" stroke-width="1.5"/></svg>'
      ),
    },
  ];

  set({
    users, servers, channels, dms, messages, customEmojis,
    friends: { "u-nova": ["u-volt"], "u-volt": ["u-nova"] },
    friendRequests: [
      { id: uid(), fromId: "u-orion", toId: "u-nova", ts: Date.now() - 50000 },
    ],
    blockedIds: {},
    settings: { compact: false, notifications: true, sounds: true, spellcheck: true, micSensitivity: 1, noiseSuppression: true, echoCancellation: true, autoGainControl: true },
    mutedIds: {},
  });
};

/* ---------- store ---------- */


export function coreCreator(set: any, get: any) {
      const audit = (serverId: string, actorId: string, action: string, detail: string) => {
        const entry: AuditEntry = { id: uid(), actorId, action, detail, ts: Date.now() };
        set((s) => ({
          servers: s.servers.map((srv) =>
            srv.id === serverId ? { ...srv, audit: [entry, ...srv.audit].slice(0, 200) } : srv
          ),
        }));
      };

      const systemMsg = (channelId: string, text: string) => {
        const msg: Message = {
          id: uid(), channelId, authorId: "system", content: text, ts: Date.now(),
          reactions: [], attachments: [], system: true,
        };
        set((s) => ({
          messages: { ...s.messages, [channelId]: [...(s.messages[channelId] ?? []), msg].slice(-500) },
        }));
      };

      return {
        hydrated: false,
        users: [], servers: [], channels: [], dms: [], messages: {},
        sessionId: null, friends: {}, friendRequests: [], blockedIds: {},
        customEmojis: [], botCommands: [], mutedIds: {}, pendingResets: {},
        notifications: [], unread: {}, boostFx: null, voicePresence: {}, voiceStates: {},
        setVoicePresence: (channelId, members) => set((s) => ({ voicePresence: { ...s.voicePresence, [channelId]: members } })),
        setVoicePresenceAll: (rooms) => set({ voicePresence: rooms }),
        setMyVoiceState: (muted, deafened) => set((s) => {
          const me = s.sessionId;
          if (!me) return {} as any;
          return { voiceStates: { ...s.voiceStates, [me]: { muted, deafened } } };
        }),
        settings: { compact: false, notifications: true, sounds: true, spellcheck: true, micSensitivity: 1, noiseSuppression: true, echoCancellation: true, autoGainControl: true },

        setHydrated: () => {
          seedIfNeeded(set, get);
          set({ hydrated: true });
        },

        /* auth */
        register: (username, displayName, password, email) => {
          const { users } = get();
          if (users.some((x) => x.username.toLowerCase() === username.toLowerCase())) {
            return "Nome de usuário já existe";
          }
          if (users.some((x) => x.email && x.email.toLowerCase() === email.toLowerCase())) {
            return "E-mail já cadastrado";
          }
          const createdAt = Date.now();
          const user: User = {
            id: uid(), username, displayName: displayName || username, email,
            password, color: pickColor(), status: "online", bio: "",
            customStatus: "", tags: ["NOVATO"], vip: false, banner: pickBanner(),
            bannerUrl: null, avatar: null, gifts: [], accent: pickColor(),
            impulse: 100, boosts: [],
            tag: makeTag(username, createdAt), createdAt,
          };
          set({ users: [...users, user], sessionId: user.id });

          const serverId = uid(), channelId = uid(), voiceId = uid();
          const channel: Channel = { id: channelId, serverId, name: "geral", type: "text", topic: "", createdAt: Date.now() };
          const voice: Channel = { id: voiceId, serverId, name: "sala-de-voz", type: "voice", topic: "", createdAt: Date.now() };
          const server: Server = {
            id: serverId, name: `${displayName || username}'s base`, icon: pickIcon(),
            description: "", banner: "void", ownerId: user.id, memberIds: [user.id],
            bannedIds: [], channelIds: [channelId, voiceId],
            roles: [{ id: uid(), name: "ADMIN", color: "#d4d4d4", permissions: PERMISSION_PRESETS.ADMIN }],
            memberRoles: {}, invites: [], public: false, events: [], audit: [],
            createdAt: Date.now(),
          };
          set((s) => ({ channels: [...s.channels, channel, voice], servers: [...s.servers, server] }));
          return null;
        },

        login: (username, password) => {
          const id = username.trim().toLowerCase();
          const user = get().users.find(
            (u) =>
              (u.username.toLowerCase() === id || u.email.toLowerCase() === id) &&
              u.password === password
          );
          if (!user) return "Credenciais inválidas";
          set({ sessionId: user.id });
          return null;
        },

        logout: () => set({ sessionId: null }),

        changePassword: (oldPw, newPw) => {
          const { sessionId, users } = get();
          const me = users.find((u) => u.id === sessionId);
          if (!me) return "Sessão inválida";
          if (me.password !== oldPw) return "Senha atual incorreta";
          if (newPw.length < 4) return "Nova senha muito curta";
          set({ users: users.map((u) => (u.id === sessionId ? { ...u, password: newPw } : u)) });
          return null;
        },

        requestPasswordReset: (idOrEmail) => {
          const q = idOrEmail.trim().toLowerCase();
          const user = get().users.find(
            (u) => u.username.toLowerCase() === q || u.email.toLowerCase() === q
          );
          // não vaza se o usuário existe
          if (!user) return { ok: true };
          const token = `${uid()}${Math.random().toString(36).slice(2, 10)}`;
          const expires = Date.now() + 30 * 60 * 1000; // 30 min
          set((s) => ({ pendingResets: { ...s.pendingResets, [user.id]: { token, expires } } }));
          const link = `${typeof window !== "undefined" ? window.location.origin : ""}/reset?token=${token}`;
          return { ok: true, link, email: user.email };
        },

        resetPassword: (token, newPw) => {
          const { pendingResets, users } = get();
          const entry = Object.entries(pendingResets).find(
            ([, r]) => r.token === token && r.expires > Date.now()
          );
          if (!entry) return "Link inválido ou expirado";
          if (newPw.length < 4) return "Senha muito curta (mín. 4 caracteres)";
          const [userId] = entry;
          set({
            users: users.map((u) => (u.id === userId ? { ...u, password: newPw } : u)),
            pendingResets: Object.fromEntries(Object.entries(pendingResets).filter(([k]) => k !== userId)),
          });
          return null;
        },

        createOwnerAccount: (password: string) => {
          const { users, servers, channels } = get();
          // Check if owner already exists
          if (users.some((u) => u.isOwner)) {
            return "Conta de dono já existe";
          }
          if (password.length < 4) return "Senha muito curta (mín. 4 caracteres)";

          const createdAt = Date.now();
          const userId = uid();
          const user: User = {
            id: userId,
            username: "blackzx",
            displayName: "00 - clutch",
            email: "digetto02157@gmail.com",
            password,
            color: "#00ff96",
            status: "online",
            bio: "Owner do Clutch",
            customStatus: "",
            tags: ["OWNER", "DEV", "VIP"],
            vip: true,
            banner: "void",
            bannerUrl: null,
            avatar: null,
            gifts: [],
            accent: "#00ff96",
            impulse: 9999,
            boosts: [],
            tag: "0000",
            createdAt,
            isOwner: true,
            isDev: true,
            twofaVerified: true,
          };
          set({ users: [...users, user], sessionId: userId });

          // Create owner server "Base do Owner" level 3
          const serverId = uid();
          const channelId = uid();
          const voiceId = uid();
          const channel: Channel = { id: channelId, serverId, name: "geral", type: "text", topic: "Base do Owner", createdAt: Date.now() };
          const voice: Channel = { id: voiceId, serverId, name: "sala-de-voz", type: "voice", topic: "", createdAt: Date.now() };
          const adminRoleId = uid();
          const adminRole: Role = { id: adminRoleId, name: "ADMIN", color: "#d4d4d4", permissions: PERMISSION_PRESETS.ADMIN };
          const server: Server = {
            id: serverId,
            name: "Base do Owner",
            icon: "🏰",
            description: "Servidor pessoal do owner",
            banner: "void",
            background: null,
            logo: null,
            ownerId: userId,
            memberIds: [userId],
            bannedIds: [],
            channelIds: [channelId, voiceId],
            roles: [adminRole],
            memberRoles: { [userId]: [adminRoleId] },
            invites: [],
            public: false,
            level: 3,
            impulse: 0,
            events: [],
            audit: [],
            createdAt: Date.now(),
          };
          set((s) => ({ channels: [...s.channels, channel, voice], servers: [...s.servers, server] }));

          return null;
        },

        // economy / store
        claimDailyCoins: () => {
          const { sessionId, users } = get();
          if (!sessionId) return "Sessão inválida";
          const me = users.find((u) => u.id === sessionId);
          if (!me) return "Usuário não encontrado";
          const now = Date.now();
          const lastDaily = me.lastDailyTs ?? 0;
          const streak = me.loginStreak ?? 0;
          const isNewDay = now - lastDaily > 24 * 60 * 60 * 1000;
          const newStreak = isNewDay ? (now - lastDaily < 48 * 60 * 60 * 1000 ? streak + 1 : 1) : streak;
          const baseCoins = 50;
          const streakBonus = Math.min(newStreak * 10, 200);
          const vipBonus = me.vip ? 50 : 0;
          const total = baseCoins + streakBonus + vipBonus;
          set({
            users: users.map((u) =>
              u.id === sessionId
                ? { ...u, coins: (u.coins ?? 0) + total, loginStreak: newStreak, lastDailyTs: now }
                : u
            ),
          });
          return null;
        },

        buyItem: (itemId) => {
          const { sessionId, users } = get();
          if (!sessionId) return "Sessão inválida";
          const me = users.find((u) => u.id === sessionId);
          if (!me) return "Usuário não encontrado";
          const item = SHOP_ITEMS.find((i) => i.id === itemId);
          const cosmetic = !item ? COSMETICS.find((c) => c.id === itemId) : null;
          if (!item && !cosmetic) return "Item n?o encontrado";
          const price = item?.cost ?? cosmetic!.price;
          const now = Date.now();
          if (!item && cosmetic) {
            const owned = (me.decorations ?? []).includes(cosmetic.id) || cosmetic.price === 0;
            if (owned) {
              set({ users: users.map((u) => {
                if (u.id !== sessionId) return u;
                const next: User = { ...u };
                if (cosmetic.kind === "decoration") next.decoOverlay = next.decoOverlay === cosmetic.id ? null : cosmetic.id;
                if (cosmetic.kind === "frame") next.frame = next.frame === cosmetic.id ? null : cosmetic.id;
                if (cosmetic.kind === "profileEffect") next.profileEffect = next.profileEffect === cosmetic.id ? null : cosmetic.id;
                if (cosmetic.kind === "nameplate") next.nameplate = next.nameplate === cosmetic.id ? null : cosmetic.id;
                return next;
              }) });
              return null;
            }
            if ((me.coins ?? 0) < price) return "Coins insuficientes";
            set({
              users: users.map((u) => {
                if (u.id !== sessionId) return u;
                const next: User = { ...u, coins: (u.coins ?? 0) - price, decorations: [...new Set([...(u.decorations ?? []), cosmetic.id])] };
                if (cosmetic.kind === "decoration") next.decoOverlay = cosmetic.id;
                if (cosmetic.kind === "frame") next.frame = cosmetic.id;
                if (cosmetic.kind === "profileEffect") next.profileEffect = cosmetic.id;
                if (cosmetic.kind === "nameplate") next.nameplate = cosmetic.id;
                return next;
              }),
            });
            return null;
          }
          if ((me.coins ?? 0) < price) return "Coins insuficientes";
          if (item.kind === "lootbox") {
            const roll = Math.random();
            set({
              users: users.map((u) => {
                if (u.id !== sessionId) return u;
                const next: User = { ...u, coins: (u.coins ?? 0) - price };
                if (roll < 0.5) next.coins = (next.coins ?? 0) + 600;
                else if (roll < 0.8) {
                  next.vip = true; next.vipTier = "bronze";
                  next.vipUntil = Math.max(now, u.vipUntil ?? 0) + 24 * 60 * 60 * 1000;
                } else {
                  const fx = ["glitch", "lgbtqi", "hacker", "fogo", "chuva", "raio"][Math.floor(Math.random() * 6)];
                  next.dmEffect = fx;
                }
                return next;
              }),
            });
            return null;
          }
          set({
            users: users.map((u) => {
              if (u.id !== sessionId) return u;
              const next: User = {
                ...u,
                coins: (u.coins ?? 0) - price,
                decorations: [...new Set([...(u.decorations ?? []), itemId])],
              };
              if (item.kind === "vip" && item.vipDays) {
                next.vip = true;
                next.vipUntil = Math.max(now, u.vipUntil ?? 0) + item.vipDays * 24 * 60 * 60 * 1000;
                if (item.vipTier) next.vipTier = item.vipTier;
              }
              if (item.kind === "pass" && item.vipDays) {
                next.clutchPassUntil = Math.max(now, u.clutchPassUntil ?? 0) + item.vipDays * 24 * 60 * 60 * 1000;
              }
              if (item.kind === "effect" && item.effectId) next.dmEffect = item.effectId;
              if (item.kind === "frame" && item.frameId) next.frame = item.frameId;
              if (item.frame) next.frame = itemId;
              if (item.nameEffect) next.nameEffect = itemId;
              if (item.kind === "entrance" && item.entranceId) next.entranceEffect = item.entranceId;
              if (item.kind === "profile" && item.profileStyleId) next.profileStyle = item.profileStyleId;
              return next;
            }),
          });
          return null;
        },

        // dev / bots
        listBots: () => {
          const { users } = get();
          return users.filter((u) => u.isBot).map((u) => ({
            id: u.id,
            username: u.username,
            displayName: u.displayName,
            token: u.password, // token stored in password field for bots
          }));
        },

        createBot: (username, displayName) => {
          const { users } = get();
          if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
            return "Nome de usuário já existe";
          }
          const token = `${uid()}${Math.random().toString(36).slice(2, 16)}`;
          const user: User = {
            id: uid(),
            username,
            displayName: displayName || username,
            email: "",
            password: token, // store token as password
            color: pickColor(),
            status: "online",
            bio: "Bot",
            customStatus: "",
            tags: ["BOT"],
            vip: false,
            banner: "void",
            bannerUrl: null,
            avatar: null,
            gifts: [],
            accent: pickColor(),
            impulse: 0,
            boosts: [],
            tag: makeTag(username, Date.now()),
            createdAt: Date.now(),
            isBot: true,
            isOwner: false,
            isDev: false,
          };
          set({ users: [...users, user] });
          return null;
        },

        regenBotToken: (botId) => {
          const { users } = get();
          const bot = users.find((u) => u.id === botId && u.isBot);
          if (!bot) return "Bot não encontrado";
          const newToken = `${uid()}${Math.random().toString(36).slice(2, 16)}`;
          set({
            users: users.map((u) => (u.id === botId ? { ...u, password: newToken } : u)),
          });
          return newToken;
        },

        deleteBot: (botId) => {
          const { users, servers, channels, messages, dms } = get();
          const bot = users.find((u) => u.id === botId && u.isBot);
          if (!bot) return;
          // Remove from servers
          const updatedServers = servers.map((s) => ({
            ...s,
            memberIds: s.memberIds.filter((id) => id !== botId),
            memberRoles: Object.fromEntries(
              Object.entries(s.memberRoles).filter(([id]) => id !== botId)
            ),
          }));
          set({
            users: users.filter((u) => u.id !== botId),
            servers: updatedServers,
          });
        },

        addBotToServer: (botId, serverId) => {
          const { users, servers } = get();
          const bot = users.find((u) => u.id === botId && u.isBot);
          if (!bot) return "Bot não encontrado";
          const server = servers.find((s) => s.id === serverId);
          if (!server) return "Servidor não encontrado";
          if (server.memberIds.includes(botId)) return "Bot já está no servidor";
          set({
            servers: servers.map((s) =>
              s.id === serverId ? { ...s, memberIds: [...s.memberIds, botId] } : s
            ),
          });
          return null;
        },

        removeBotFromServer: (botId, serverId) => {
          const { servers } = get();
          set({
            servers: servers.map((s) =>
              s.id === serverId
                ? { ...s, memberIds: s.memberIds.filter((id) => id !== botId) }
                : s
            ),
          });
        },

        deleteAccount: () => {
          const { sessionId, users, servers, channels, messages, dms } = get();
          if (!sessionId) return;
          const me = users.find((u) => u.id === sessionId);
          if (me?.isOwner) return; // conta owner nunca é apagada
          // remove usuário dos servidores; deleta servidores que ele possui sozinho
          const ownedOnly = servers.filter((s) => s.ownerId === sessionId && s.memberIds.length === 1).map((s) => s.id);
          const ownedChannels = new Set(channels.filter((c) => ownedOnly.includes(c.serverId)).map((c) => c.id));
          set({
            users: users.filter((u) => u.id !== sessionId),
            servers: servers
              .filter((s) => !ownedOnly.includes(s.id))
              .map((s) => ({
                ...s,
                memberIds: s.memberIds.filter((id) => id !== sessionId),
                bannedIds: s.bannedIds.filter((id) => id !== sessionId),
              })),
            channels: channels.filter((c) => !ownedChannels.has(c.id)),
            dms: dms.map((d) => ({ ...d, memberIds: d.memberIds.filter((id) => id !== sessionId) })),
            messages: Object.fromEntries(
              Object.entries(messages).filter(([k]) => !ownedChannels.has(k))
            ),
            sessionId: null,
          });
        },

        updateProfile: (patch) => {
          const { sessionId } = get();
          if (!sessionId) return;
          // whitelist: impede escalação de privilégio (isOwner/isDev/impulse/etc.)
          const ALLOWED: (keyof User)[] = [
            "displayName", "bio", "customStatus", "tags", "vip",
            "banner", "bannerUrl", "accent", "status", "avatar",
            "entranceEffect", "profileStyle", "iconEffect", "blurColor", "dmEffect", "profileFont", "activeTag", "layout",
            "decoOverlay", "bannerPos", "bannerScale", "cardStyle",
            "profileEffect", "nameplate", "nameColor", "pronouns",
            "privacyFriendRequests", "privacyDms", "privacyShowActivity",
          ];
          const safe = Object.fromEntries(
            Object.entries(patch).filter(([k]) => ALLOWED.includes(k as keyof User))
          ) as Partial<User>;
          set((s) => ({ users: s.users.map((u) => (u.id === sessionId ? { ...u, ...safe } : u)) }));
        },

        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

        /* amigos */
        sendFriendRequest: (query) => {
          const { users, sessionId, friendRequests } = get();
          const me = sessionId!;
          // aceita "username", "username#tag" ou @username#tag
          const q = query.trim().replace(/^@/, "");
          const hash = q.indexOf("#");
          const username = (hash >= 0 ? q.slice(0, hash) : q).toLowerCase();
          const tag = hash >= 0 ? q.slice(hash + 1).toUpperCase() : null;
          const target = users.find(
            (u) => u.username.toLowerCase() === username && (!tag || (u.tag ?? "0000").toUpperCase() === tag)
          );
          if (!target) return tag ? "Usuário não encontrado — confira o #tag" : "Usuário não encontrado";
          if (target.id === me) return "Você não pode se adicionar";
          const myFriends = get().friends[me] ?? [];
          const theirFriends = get().friends[target.id] ?? [];
          if (myFriends.includes(target.id) || theirFriends.includes(me)) return "Vocês já são amigos";
          if ((get().blockedIds[me] ?? []).includes(target.id)) return "Desbloqueie o usuário primeiro";
          if ((get().blockedIds[target.id] ?? []).includes(me)) return "Este usuário não aceita pedidos de amizade";
          if (target.privacyFriendRequests === "none") return "Este usuário não está aceitando solicitações de amizade";
          if (friendRequests.some((r) => r.fromId === me && r.toId === target.id)) return "Solicitação já enviada";
          // o outro já me adicionou -> aceita na hora
          const reverse = friendRequests.find((r) => r.fromId === target.id && r.toId === me);
          if (reverse) {
            set((s) => ({
              friendRequests: s.friendRequests.filter((r) => r.id !== reverse.id),
              friends: {
                ...s.friends,
                [me]: [...new Set([...(s.friends[me] ?? []), target.id])],
                [target.id]: [...new Set([...(s.friends[target.id] ?? []), me])],
              },
            }));
            return null;
          }
          const req: FriendRequest = { id: uid(), fromId: me, toId: target.id, ts: Date.now() };
          set({ friendRequests: [...friendRequests, req] });
          return null;
        },

        acceptRequest: (id) => {
          const { friendRequests, sessionId } = get();
          const req = friendRequests.find((r) => r.id === id && r.toId === sessionId);
          if (!req) return;
          const me = sessionId!;
          set((s) => ({
            friendRequests: s.friendRequests.filter((r) => r.id !== id),
            friends: {
              ...s.friends,
              [me]: [...new Set([...(s.friends[me] ?? []), req.fromId])],
              [req.fromId]: [...new Set([...(s.friends[req.fromId] ?? []), me])],
            },
          }));
        },

        declineRequest: (id) => {
          set((s) => ({ friendRequests: s.friendRequests.filter((r) => r.id !== id) }));
        },

        cancelRequest: (id) => {
          set((s) => ({ friendRequests: s.friendRequests.filter((r) => r.id !== id) }));
        },

        removeFriend: (userId) => {
          const me = get().sessionId!;
          set((s) => {
            const f = { ...s.friends };
            f[me] = (f[me] ?? []).filter((id) => id !== userId);
            f[userId] = (f[userId] ?? []).filter((id) => id !== me);
            return { friends: f };
          });
        },

        blockUser: (userId) => {
          const me = get().sessionId!;
          set((s) => {
            const f = { ...s.friends };
            f[me] = (f[me] ?? []).filter((id) => id !== userId);
            f[userId] = (f[userId] ?? []).filter((id) => id !== me);
            return {
              blockedIds: { ...s.blockedIds, [me]: [...new Set([...(s.blockedIds[me] ?? []), userId])] },
              friends: f,
            };
          });
        },

        unblockUser: (userId) => {
          const me = get().sessionId!;
          set((s) => ({
            blockedIds: { ...s.blockedIds, [me]: (s.blockedIds[me] ?? []).filter((id) => id !== userId) },
          }));
        },

        sendGift: (toId, giftId) => {
          const { sessionId, users } = get();
          if (!sessionId) return "Faça login";
          if (toId === sessionId) return "Você não pode se presentear";
          const target = users.find((u) => u.id === toId);
          if (!target) return "Usuário não encontrado";
          if ((get().blockedIds[sessionId] ?? []).includes(toId)) return "Você bloqueou esse usuário";
          const isFriend = (get().friends[sessionId] ?? []).includes(toId);
          const hasDm = get().dms.some((d) => !d.name && d.memberIds.includes(sessionId) && d.memberIds.includes(toId));
          if (!isFriend && !hasDm) return "só é possível presentear amigos ou contatos em DM";
          const gdef = giftMetaById(giftId);
          if (!gdef) return "presente inválido";
          if (gdef.vipOnly && !canUseAnimatedGifts(users.find((u) => u.id === sessionId))) {
            return "figurinhas animadas são exclusivas de VIP (Ouro+)";
          }
          if (gdef.animated && !canUseAnimatedGifts(users.find((u) => u.id === sessionId))) {
            return "gifts animados são exclusivos de VIP (Ouro+)";
          }
          const gift: import("./types").GiftEntry = { id: uid(), giftId, fromId: sessionId, ts: Date.now() };
          const sender = users.find((u) => u.id === sessionId);
          const notif: AppNotification = {
            id: uid(), userId: toId, kind: "gift",
            title: "Você recebeu um presente",
            body: `${sender?.displayName ?? "Alguém"} enviou ${gdef.name}`,
            ts: Date.now(), read: false,
          };
          set((s) => ({
            users: s.users.map((u) => (u.id === toId ? { ...u, gifts: [...(u.gifts ?? []), gift] } : u)),
            notifications: [notif, ...(s.notifications ?? [])].slice(0, 300),
          }));
          return null;
        },

        /* dms */
        openDm: (userId) => {
          const { dms, sessionId, users } = get();
          const me = sessionId!;
          const existing = dms.find(
            (d) => !d.name && d.memberIds.length === 2 && d.memberIds.includes(userId) && d.memberIds.includes(me)
          );
          if (existing) return existing.id;
          const target = users.find((u) => u.id === userId);
          if (!target) return "";
          if ((get().blockedIds[me] ?? []).includes(userId) || (get().blockedIds[userId] ?? []).includes(me)) return "";
          const isFriend = (get().friends[me] ?? []).includes(userId) || (get().friends[userId] ?? []).includes(me);
          const dmPrivacy = target.privacyDms ?? "everyone";
          if (dmPrivacy === "none" && !isFriend) return "";
          if (dmPrivacy === "friends" && !isFriend) return "";
          const dm: DmChannel = { id: uid(), memberIds: [me, userId], name: null, createdAt: Date.now() };
          set((s) => ({ dms: [...s.dms, dm] }));
          return dm.id;
        },

        createGroupDm: (name, memberIds) => {
          const { sessionId } = get();
          const dm: DmChannel = {
            id: uid(), memberIds: [...new Set([sessionId!, ...memberIds])],
            name, createdAt: Date.now(),
          };
          set((s) => ({ dms: [...s.dms, dm] }));
          return dm.id;
        },

        /* mensagens */
        sendMessage: (channelId, content, opts) => {
          const { sessionId, dms } = get();
          const hasEmbed = !!(opts?.embeds?.length);
          const hasComponents = !!(opts?.components?.length);
          if (!sessionId || (!content.trim() && !opts?.attachments?.length && !hasEmbed && !hasComponents)) return;
          // anti-spam: no máximo 6 mensagens a cada 5 segundos por usuário
          const nowTs = Date.now();
          const arr = (spamBuckets.get(sessionId) ?? []).filter((t) => nowTs - t < 5000);
          if (arr.length >= 6) return;
          arr.push(nowTs);
          spamBuckets.set(sessionId, arr);
          // slowmode do canal: bloqueia se o último envio foi há menos de X segundos
          const chObj = get().channels.find((c) => c.id === channelId);
          if (chObj?.slowmode && chObj.slowmode > 0) {
            const key = `${sessionId}:${channelId}`;
            const last = slowModeLast.get(key) ?? 0;
            if (nowTs - last < chObj.slowmode * 1000) return;
            slowModeLast.set(key, nowTs);
          }
          // canal trancado: só quem gerencia canais pode escrever
          const srvObj = chObj ? get().servers.find((s) => s.id === chObj.serverId) : undefined;
          const isOwnerSrv = srvObj?.ownerId === sessionId;
          const canManage = isOwnerSrv || (srvObj ? hasPerm(srvObj, sessionId, "manageChannels") : false);
          if (chObj?.locked && !canManage) return;
          // moderação: timeout, palavras proibidas e bloqueio de links
          if (srvObj && !canManage) {
            const until = srvObj.timeouts?.[sessionId] ?? 0;
            if (until > nowTs) return; // silenciado (timeout)
            const mod = srvObj.moderation;
            if (mod?.bannedWords?.length) {
              const low = content.toLowerCase();
              if (mod.bannedWords.some((w) => w && low.includes(w))) return;
            }
            if (mod?.blockLinks && /https?:\/\/|www\./i.test(content)) return;
          }
          const normEmbeds = (opts?.embeds ?? []).slice(0, 10).map((e) => ({
            title: e.title?.slice(0, 256),
            description: e.description?.slice(0, 4096),
            url: e.url?.slice(0, 512),
            color: e.color?.slice(0, 20),
            image: e.image?.slice(0, 1024),
            thumbnail: e.thumbnail?.slice(0, 1024),
            author: e.author ? { name: e.author.name?.slice(0, 256) ?? "", iconUrl: e.author.iconUrl?.slice(0, 1024), url: e.author.url?.slice(0, 512) } : undefined,
            footer: e.footer ? { text: e.footer.text?.slice(0, 2048) ?? "", iconUrl: e.footer.iconUrl?.slice(0, 1024) } : undefined,
            fields: (e.fields ?? []).slice(0, 25).map((f) => ({ name: f.name?.slice(0, 256) ?? "", value: f.value?.slice(0, 1024) ?? "", inline: !!f.inline })),
            timestamp: typeof e.timestamp === "number" ? e.timestamp : undefined,
          }));
          const normComponents = (opts?.components ?? []).slice(0, 5).map((row) => ({
            type: "action_row" as const,
            components: (row.components ?? []).slice(0, 5).map((c) => ({
              type: "button" as const,
              style: c.style ?? "secondary",
              label: (c.label ?? "Botão").slice(0, 80),
              customId: c.customId?.slice(0, 100),
              url: c.url?.slice(0, 512),
              emoji: c.emoji?.slice(0, 32),
              disabled: !!c.disabled,
            })),
          }));
          const msg: Message = {
            id: uid(), channelId, authorId: sessionId,
            content: content.trim(), ts: Date.now(),
            replyTo: opts?.replyTo, reactions: [], attachments: opts?.attachments ?? [],
            ...(normEmbeds.length ? { embeds: normEmbeds } : {}),
            ...(normComponents.length ? { components: normComponents } : {}),
          };
          // menções: @username e @everyone -> notificação + indicador vermelho/branco
          const st = get();
          const ch = st.channels.find((c) => c.id === channelId);
          const srv = ch ? st.servers.find((s) => s.id === ch.serverId) : undefined;
          const everyone = /@everyone\b/.test(content);
          const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const mentioned = st.users.filter(
            (u) => u.id !== sessionId && u.username && new RegExp(`@${esc(u.username)}\\b`, "i").test(content)
          );
          const targets = new Set<string>(mentioned.map((u) => u.id));
          if (everyone && srv) srv.memberIds.forEach((id) => { if (id !== sessionId) targets.add(id); });
          const dm0 = st.dms.find((d) => d.id === channelId);
          if (dm0) {
            const other = dm0.memberIds.find((id) => id !== sessionId);
            if (other) targets.add(other);
          }
          const notifs: AppNotification[] = [...targets].map((uidT) => ({
            id: uid(), userId: uidT,
            kind: everyone ? "everyone" : mentioned.some((m) => m.id === uidT) ? "mention" : "system",
            title: everyone ? "@everyone" : "Você foi mencionado",
            body: `${st.users.find((u) => u.id === sessionId)?.displayName ?? "Alguém"}: ${content.trim().slice(0, 80)}`,
            channelId, serverId: srv?.id, ts: Date.now(), read: false,
          }));
          set((s) => {
            const unread = { ...(s.unread ?? {}) };
            for (const uidT of targets) {
              const mine = { ...(unread[uidT] ?? {}) };
              const cur = mine[channelId] ?? { count: 0, mention: false };
              mine[channelId] = { count: cur.count + 1, mention: cur.mention || everyone || mentioned.some((m) => m.id === uidT) };
              unread[uidT] = mine;
            }
            return {
              messages: {
                ...s.messages,
                [channelId]: [...(s.messages[channelId] ?? []), msg].slice(-500),
              },
              // ganha clutch impulse por atividade
              users: s.users.map((u) =>
                u.id === sessionId ? { ...u, impulse: Math.min(IMPULSE_CAP, (u.impulse ?? 0) + IMPULSE_PER_MSG) } : u
              ),
              notifications: [...notifs, ...(s.notifications ?? [])].slice(0, 300),
              unread,
            };
          });

          // resposta automática fake em DMs com usuários seed (bots)
          const dm = dms.find((d) => d.id === channelId);
          if (dm && !dm.name && dm.memberIds.length === 2) {
            const otherId = dm.memberIds.find((id) => id !== sessionId);
            if (otherId && otherId.startsWith("u-")) {
              const phrase = REPLY_PHRASES[Math.floor(Math.random() * REPLY_PHRASES.length)];
              setTimeout(() => {
                const reply: Message = {
                  id: uid(), channelId, authorId: otherId!,
                  content: phrase, ts: Date.now(), reactions: [], attachments: [],
                };
                set((s) => ({
                  messages: {
                    ...s.messages,
                    [channelId]: [...(s.messages[channelId] ?? []), reply].slice(-500),
                  },
                }));
              }, 1200 + Math.random() * 2500);
            }
          }
        },

        editMessage: (id, content) => {
          set((s) => ({
            messages: Object.fromEntries(
              Object.entries(s.messages).map(([k, list]) => [
                k,
                list.map((msg) => (msg.id === id ? { ...msg, content: content.trim(), edited: true } : msg)),
              ])
            ),
          }));
        },

        deleteMessage: (id) => {
          set((s) => ({
            messages: Object.fromEntries(
              Object.entries(s.messages).map(([k, list]) => [k, list.filter((msg) => msg.id !== id)])
            ),
          }));
        },

        toggleReaction: (messageId, emoji) => {
          const { sessionId } = get();
          if (!sessionId) return;
          set((s) => ({
            messages: Object.fromEntries(
              Object.entries(s.messages).map(([k, list]) => [
                k,
                list.map((msg) => {
                  if (msg.id !== messageId) return msg;
                  const reactions = [...msg.reactions];
                  const idx = reactions.findIndex((r) => r.emoji === emoji);
                  if (idx === -1) {
                    reactions.push({ emoji, userIds: [sessionId] });
                  } else {
                    const r = reactions[idx];
                    if (r.userIds.includes(sessionId)) {
                      r.userIds = r.userIds.filter((id) => id !== sessionId);
                      if (r.userIds.length === 0) reactions.splice(idx, 1);
                    } else {
                      reactions[idx] = { ...r, userIds: [...r.userIds, sessionId] };
                    }
                  }
                  return { ...msg, reactions };
                }),
              ])
            ),
          }));
        },

        togglePin: (messageId) => {
          set((s) => ({
            messages: Object.fromEntries(
              Object.entries(s.messages).map(([k, list]) => [
                k,
                list.map((msg) => (msg.id === messageId ? { ...msg, pinned: !msg.pinned } : msg)),
              ])
            ),
          }));
        },

        toggleMute: (channelId) => {
          const me = get().sessionId;
          if (!me) return;
          set((s) => {
            const mine = s.mutedIds[me] ?? [];
            return {
              mutedIds: {
                ...s.mutedIds,
                [me]: mine.includes(channelId) ? mine.filter((id) => id !== channelId) : [...mine, channelId],
              },
            };
          });
        },

        /* servidores */
        createServer: (name, opts) => {
          const { sessionId } = get();
          if (!sessionId) return "";
          const serverId = uid(), channelId = uid(), voiceId = uid();
          const channel: Channel = { id: channelId, serverId, name: "geral", type: "text", topic: "", createdAt: Date.now() };
          const voice: Channel = { id: voiceId, serverId, name: "sala-de-voz", type: "voice", topic: "", createdAt: Date.now() };
          const server: Server = {
            id: serverId, name, icon: pickIcon(), description: opts?.description?.trim() ?? "",
            banner: opts?.banner ?? "void", background: opts?.background, logo: opts?.logo ?? null,
            ownerId: sessionId, memberIds: [sessionId], bannedIds: [],
            channelIds: [channelId, voiceId],
            roles: [{ id: uid(), name: "ADMIN", color: "#d4d4d4", permissions: PERMISSION_PRESETS.ADMIN }],
            memberRoles: {}, invites: [], public: !!opts?.public, level: 0, impulse: 0, events: [], audit: [],
            createdAt: Date.now(),
          };
          set((s) => ({ channels: [...s.channels, channel, voice], servers: [...s.servers, server] }));
          audit(serverId, sessionId, "CREATE_SERVER", `criou o servidor ${name}`);
          return serverId;
        },

        deleteServer: (id) => {
          const { sessionId, channels, servers } = get();
          const srv = servers.find((s) => s.id === id);
          if (!srv || srv.ownerId !== sessionId) return;
          const chIds = new Set(channels.filter((c) => c.serverId === id).map((c) => c.id));
          set((s) => ({
            servers: s.servers.filter((x) => x.id !== id),
            channels: s.channels.filter((c) => c.serverId !== id),
            messages: Object.fromEntries(Object.entries(s.messages).filter(([k]) => !chIds.has(k))),
          }));
        },

        updateServer: (id, patch) => {
          const { sessionId } = get();
          // whitelist: impede takeover (ownerId/memberIds/bannedIds/roles não podem vir no patch)
          const ALLOWED: (keyof Server)[] = ["name", "description", "banner", "background", "logo", "public", "rules", "welcomeMessage"];
          const safe = Object.fromEntries(
            Object.entries(patch).filter(([k]) => ALLOWED.includes(k as keyof Server))
          ) as Partial<Server>;
          set((s) => ({
            servers: s.servers.map((srv) => (srv.id === id ? { ...srv, ...safe } : srv)),
          }));
          audit(id, sessionId!, "UPDATE_SERVER", `editou o servidor`);
        },

        transferOwnership: (serverId, newOwnerId) => {
          const { sessionId, servers, users } = get();
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "Servidor não encontrado";
          if (srv.ownerId !== sessionId) return "Apenas o proprietário pode transferir";
          if (newOwnerId === sessionId) return "Você já é o proprietário";
          if (!srv.memberIds.includes(newOwnerId)) return "O novo proprietário precisa ser membro do servidor";
          const target = users.find((u) => u.id === newOwnerId);
          set((s) => ({
            servers: s.servers.map((x) => (x.id === serverId ? { ...x, ownerId: newOwnerId } : x)),
          }));
          audit(serverId, sessionId!, "TRANSFER_OWNER", `transferiu a propriedade para ${target?.displayName ?? target?.username ?? newOwnerId}`);
          return null;
        },

        joinByCode: (code) => {
          const { servers, sessionId, blockedIds } = get();
          // aceita código puro ou link completo .../invite/CODIGO
          const raw = code.trim().replace(/\/+$/, "");
          const seg = raw.split("/").pop() ?? raw;
          const normalized = seg.split("?")[0].toUpperCase();
          const srv = servers.find((s) => s.invites.some((i) => i.code.toUpperCase() === normalized));
          if (!srv) return "Convite inválido";
          if (srv.memberIds.includes(sessionId!)) return "Você já está neste servidor";
          if (srv.bannedIds.includes(sessionId!)) return "Você está banido deste servidor";
          if ((blockedIds[sessionId!] ?? []).includes(srv.ownerId)) return "Não é possível entrar";
          const invite = srv.invites.find((i) => i.code.toUpperCase() === normalized)!;
          if (invite.expiresAt && invite.expiresAt < Date.now()) return "Convite expirado";
          if (invite.maxUses !== null && invite.uses >= invite.maxUses) return "Convite esgotado";
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === srv.id
                ? {
                    ...x,
                    memberIds: [...x.memberIds, sessionId!],
                    invites: x.invites.map((i) => (i.code === invite.code ? { ...i, uses: i.uses + 1 } : i)),
                  }
                : x
            ),
          }));
          const general = get().channels.find((c) => c.serverId === srv.id && c.type === "text");
          if (general) systemMsg(general.id, `${get().users.find((u) => u.id === sessionId)?.displayName} entrou no servidor`);
          return null;
        },

        joinPublic: (id) => {
          const { servers, sessionId } = get();
          const srv = servers.find((s) => s.id === id);
          if (!srv || !srv.public) return;
          if (srv.memberIds.includes(sessionId!)) return;
          if (srv.bannedIds.includes(sessionId!)) return;
          set((s) => ({
            servers: s.servers.map((x) => (x.id === id ? { ...x, memberIds: [...x.memberIds, sessionId!] } : x)),
          }));
          const general = get().channels.find((c) => c.serverId === id && c.type === "text");
          if (general) systemMsg(general.id, `${get().users.find((u) => u.id === sessionId)?.displayName} entrou no servidor`);
        },

        leaveServer: (id) => {
          const { sessionId, channels } = get();
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === id
                ? { ...srv, memberIds: srv.memberIds.filter((m) => m !== sessionId) }
                : srv
            ),
          }));
          const general = channels.find((c) => c.serverId === id && c.type === "text");
          if (general) systemMsg(general.id, `${get().users.find((u) => u.id === sessionId)?.displayName} saiu do servidor`);
        },

        createChannel: (serverId, name, type = "text", categoryId) => {
          const siblings = get().channels.filter((c) => c.serverId === serverId);
          const channel: Channel = {
            id: uid(), serverId, name, type, topic: "", createdAt: Date.now(),
            categoryId: categoryId ?? null,
            position: siblings.length,
          };
          set((s) => ({
            channels: [...s.channels, channel],
            servers: s.servers.map((srv) =>
              srv.id === serverId ? { ...srv, channelIds: [...srv.channelIds, channel.id] } : srv
            ),
          }));
          audit(serverId, get().sessionId!, "CREATE_CHANNEL", `criou #${name}`);
          return channel.id;
        },

        updateChannel: (id, patch) => {
          // whitelist: serverId/type não podem ser sobrescritos
          const ALLOWED_CH = ["name", "topic", "private", "allowedRoleIds", "categoryId", "position", "slowmode", "icon", "locked"];
          const safe = Object.fromEntries(
            Object.entries(patch).filter(([k]) => ALLOWED_CH.includes(k))
          ) as Partial<Channel>;
          if (safe.allowedRoleIds) safe.allowedRoleIds = [...new Set(safe.allowedRoleIds)];
          if (safe.slowmode !== undefined) safe.slowmode = Math.max(0, Math.min(21600, Math.floor(Number(safe.slowmode) || 0)));
          set((s) => ({ channels: s.channels.map((c) => (c.id === id ? { ...c, ...safe } : c)) }));
        },

        /* ---------- categorias de canais ---------- */
        createCategory: (serverId, name) => {
          const srv = get().servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          const cats = srv.categories ?? [];
          const cat: Category = { id: uid(), serverId, name: name.trim().slice(0, 40) || "Categoria", position: cats.length };
          set((s) => ({
            servers: s.servers.map((x) => (x.id === serverId ? { ...x, categories: [...(x.categories ?? []), cat] } : x)),
          }));
          audit(serverId, get().sessionId!, "CREATE_CATEGORY", `criou categoria ${cat.name}`);
          return cat.id;
        },

        updateCategory: (serverId, categoryId, patch) => {
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId
                ? { ...x, categories: (x.categories ?? []).map((c) => (c.id === categoryId ? { ...c, ...patch } : c)) }
                : x
            ),
          }));
        },

        deleteCategory: (serverId, categoryId) => {
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId ? { ...x, categories: (x.categories ?? []).filter((c) => c.id !== categoryId) } : x
            ),
            channels: s.channels.map((c) => (c.categoryId === categoryId ? { ...c, categoryId: null } : c)),
          }));
        },

        /* move o canal uma posição para cima/baixo dentro do servidor */
        moveChannel: (channelId, dir) => {
          const { channels } = get();
          const ch = channels.find((c) => c.id === channelId);
          if (!ch) return;
          const siblings = channels
            .filter((c) => c.serverId === ch.serverId && (c.categoryId ?? null) === (ch.categoryId ?? null))
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
          const idx = siblings.findIndex((c) => c.id === channelId);
          const target = idx + dir;
          if (target < 0 || target >= siblings.length) return;
          // normaliza posições (canais antigos podem ter position undefined) e troca os dois
          const order = [...siblings];
          const tmp = order[idx];
          order[idx] = order[target];
          order[target] = tmp;
          const posOf = new Map(order.map((c, i) => [c.id, i]));
          set((s) => ({
            channels: s.channels.map((c) => (posOf.has(c.id) ? { ...c, position: posOf.get(c.id)! } : c)),
          }));
        },

        deleteChannel: (id) => {
          const { sessionId, channels } = get();
          const ch = channels.find((c) => c.id === id);
          if (!ch) return;
          set((s) => ({
            channels: s.channels.filter((c) => c.id !== id),
            servers: s.servers.map((srv) =>
              srv.id === ch.serverId ? { ...srv, channelIds: srv.channelIds.filter((x) => x !== id) } : srv
            ),
            messages: { ...s.messages, [id]: [] },
          }));
          audit(ch.serverId, sessionId!, "DELETE_CHANNEL", `excluiu #${ch.name}`);
        },

        createInvite: (serverId, customCode, opts) => {
          const srv = get().servers.find((s) => s.id === serverId);
          if (!srv) return "Servidor não encontrado — sincronize e tente novamente";
          const wanted = (customCode ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
          if (customCode !== undefined && wanted.length < 3) return "Código deve ter ao menos 3 caracteres";
          const code = wanted || Math.random().toString(36).slice(2, 8).toUpperCase();
          if (srv?.invites.some((i) => i.code === code)) return "Esse código de convite já existe";
          const maxUses = opts?.maxUses && opts.maxUses > 0 ? Math.floor(opts.maxUses) : null;
          const expiresAt = opts?.expiresAt && opts.expiresAt > Date.now() ? opts.expiresAt : null;
          const invite: Invite = { code, createdBy: get().sessionId!, uses: 0, maxUses, expiresAt, createdAt: Date.now() };
          set((s) => ({
            servers: s.servers.map((srv) => (srv.id === serverId ? { ...srv, invites: [...srv.invites, invite] } : srv)),
          }));
          audit(serverId, get().sessionId!, "CREATE_INVITE", `criou convite ${code}${maxUses ? ` (${maxUses} usos)` : ""}${expiresAt ? " (expira)" : ""}`);
          return code;
        },

        revokeInvite: (serverId, code) => {
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId ? { ...srv, invites: srv.invites.filter((i) => i.code !== code) } : srv
            ),
          }));
        },

        kickMember: (serverId, userId) => {
          const { sessionId } = get();
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId ? { ...srv, memberIds: srv.memberIds.filter((m) => m !== userId) } : srv
            ),
          }));
          audit(serverId, sessionId!, "KICK", `expulsou ${get().users.find((u) => u.id === userId)?.username}`);
        },

        banMember: (serverId, userId) => {
          const { sessionId } = get();
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId
                ? { ...srv, memberIds: srv.memberIds.filter((m) => m !== userId), bannedIds: [...srv.bannedIds, userId] }
                : srv
            ),
          }));
          audit(serverId, sessionId!, "BAN", `baniu ${get().users.find((u) => u.id === userId)?.username}`);
        },

        unbanMember: (serverId, userId) => {
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId ? { ...srv, bannedIds: srv.bannedIds.filter((b) => b !== userId) } : srv
            ),
          }));
        },

        createRole: (serverId, name, color, permissions = []) => {
          const role: Role = { id: uid(), name: name.toUpperCase().slice(0, 16), color, permissions };
          set((s) => ({
            servers: s.servers.map((srv) => (srv.id === serverId ? { ...srv, roles: [...srv.roles, role] } : srv)),
          }));
          audit(serverId, get().sessionId!, "CREATE_ROLE", `criou cargo ${role.name}`);
        },

        deleteRole: (serverId, roleId) => {
          set((s) => ({
            servers: s.servers.map((srv) => {
              if (srv.id !== serverId) return srv;
              const memberRoles = Object.fromEntries(
                Object.entries(srv.memberRoles).map(([uid2, roles]) => [uid2, roles.filter((r) => r !== roleId)])
              );
              return { ...srv, roles: srv.roles.filter((r) => r.id !== roleId), memberRoles };
            }),
          }));
        },

        toggleMemberRole: (serverId, userId, roleId) => {
          set((s) => ({
            servers: s.servers.map((srv) => {
              if (srv.id !== serverId || userId === srv.ownerId) return srv;
              const current = srv.memberRoles[userId] ?? [];
              const next = current.includes(roleId) ? current.filter((r) => r !== roleId) : [...current, roleId];
              return { ...srv, memberRoles: { ...srv.memberRoles, [userId]: next } };
            }),
          }));
        },

        setServerNickname: (serverId, userId, nick) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sess?o inv?lida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor n?o encontrado";
          const canManage = sessionId === userId || srv.ownerId === sessionId || hasPerm(srv, sessionId, "manageRoles");
          if (!canManage) return "sem permiss?o";
          const clean = nick.trim().slice(0, 32);
          set((s) => ({
            servers: s.servers.map((x) => {
              if (x.id !== serverId) return x;
              const nicknames = { ...(x.nicknames ?? {}) };
              if (!clean) delete nicknames[userId]; else nicknames[userId] = clean;
              return { ...x, nicknames };
            }),
          }));
          return null;
        },

        /* insígnia com imagem do cargo (dataURL) */
        setRoleBadge: (serverId, roleId, badgeImage) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId && !hasPerm(srv, sessionId, "manageRoles")) return "sem permissão";
          if (badgeImage && badgeImage.length > 400_000) return "imagem muito grande (máx ~300KB)";
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId
                ? { ...x, roles: x.roles.map((r) => (r.id === roleId ? { ...r, badgeImage: badgeImage ?? undefined } : r)) }
                : x
            ),
          }));
          return null;
        },

        /* figurinha do cargo — desbloqueia no nível 3 do servidor */
        setRoleEmoji: (serverId, roleId, emoji) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId && !hasPerm(srv, sessionId, "manageRoles")) return "sem permissão";
          const clean = (emoji ?? "").trim().slice(0, 4);
          if (clean && (srv.level ?? 0) < 3) return "figurinha no cargo desbloqueia no nível 3 (Império)";
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId
                ? { ...x, roles: x.roles.map((r) => (r.id === roleId ? { ...r, emoji: clean || undefined } : r)) }
                : x
            ),
          }));
          return null;
        },

        createEvent: (serverId, ev) => {
          const event: ServerEvent = { ...ev, id: uid(), going: [] };
          set((s) => ({
            servers: s.servers.map((srv) => (srv.id === serverId ? { ...srv, events: [...srv.events, event] } : srv)),
          }));
          audit(serverId, get().sessionId!, "CREATE_EVENT", `criou evento ${ev.name}`);
        },

        deleteEvent: (serverId, eventId) => {
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId ? { ...srv, events: srv.events.filter((e) => e.id !== eventId) } : srv
            ),
          }));
        },

        toggleEventGoing: (serverId, eventId) => {
          const { sessionId } = get();
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId
                ? {
                    ...srv,
                    events: srv.events.map((e) =>
                      e.id === eventId
                        ? { ...e, going: e.going.includes(sessionId!) ? e.going.filter((g) => g !== sessionId) : [...e.going, sessionId!] }
                        : e
                    ),
                  }
                : srv
            ),
          }));
        },

        addEmoji: (name, url, serverId) => {
          // limite de emojis por nível do servidor
          if (serverId) {
            const srv = get().servers.find((s) => s.id === serverId);
            const lvl = levelInfo(srv?.level);
            const count = get().customEmojis.filter((e) => e.serverId === serverId).length;
            if (srv && count >= lvl.emojiMax) {
              return `limite de ${lvl.emojiMax} emojis atingido (nível ${lvl.level} — ${lvl.label})`;
            }
          }
          const emoji: CustomEmoji = { id: uid(), serverId: serverId ?? null, name: name.replace(/\s/g, "_").slice(0, 24), url };
          set((s) => ({ customEmojis: [...s.customEmojis, emoji] }));
          return null;
        },

        deleteEmoji: (id) => {
          set((s) => ({ customEmojis: s.customEmojis.filter((e) => e.id !== id) }));
        },

        registerCommands: (botId, commands) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          const bot = get().users.find((u) => u.id === botId);
          if (!bot || !bot.isBot) return "bot não encontrado";
          if (!me?.isOwner && !me?.isDev && bot.ownerId !== me?.id) return "sem permissão";
          const clean = (commands ?? [])
            .filter((c) => c && c.name)
            .map((c) => ({
              id: uid(),
              botId,
              name: String(c.name).toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32),
              description: String(c.description ?? "").slice(0, 100),
              usage: c.usage ? String(c.usage).slice(0, 100) : undefined,
            }))
            .filter((c) => c.name.length > 0)
            .slice(0, 50);
          set((s) => ({
            botCommands: [
              ...(s.botCommands ?? []).filter((x) => x.botId !== botId),
              ...clean,
            ],
          }));
          return null;
        },

        clearBotCommands: (botId) => {
          set((s) => ({ botCommands: (s.botCommands ?? []).filter((c) => c.botId !== botId) }));
        },

        /* boost de servidor — estilo Nitro: gasta impulse pessoal, sobe nível do server */
        boostServer: (serverId) => {
          const { sessionId, users, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (!srv.memberIds.includes(sessionId)) return "você não é membro";
          const me = users.find((u) => u.id === sessionId);
          if ((me?.impulse ?? 0) < BOOST_COST) return `impulse insuficiente (precisa de ${BOOST_COST})`;
          // limite total: 2 impulsos por pessoa (para sempre)
          if ((me?.boosts?.length ?? 0) >= 2) return "limite de 2 impulsos por pessoa atingido";
          const lvl = levelInfo(srv.level);
          if ((srv.level ?? 0) >= SERVER_LEVELS.length - 1 && (srv.impulse ?? 0) >= lvl.impulseMax) {
            return "servidor já está no nível máximo";
          }
          const prevLevel = srv.level ?? 0;
          let newLevel = prevLevel;
          set((s) => ({
            users: s.users.map((u) =>
              u.id === sessionId
                ? { ...u, impulse: (u.impulse ?? 0) - BOOST_COST, boosts: [...(u.boosts ?? []), serverId] }
                : u
            ),
            servers: s.servers.map((x) => {
              if (x.id !== serverId) return x;
              let level = x.level ?? 0;
              let impulse = (x.impulse ?? 0) + 1;
              // encheu a barra do nível → sobe de nível e zera o progresso
              while (level < SERVER_LEVELS.length - 1 && impulse >= SERVER_LEVELS[level].impulseMax) {
                impulse -= SERVER_LEVELS[level].impulseMax;
                level += 1;
              }
              newLevel = level;
              const cap = SERVER_LEVELS[level].impulseMax;
              return { ...x, level, impulse: Math.min(impulse, cap) };
            }),
          }));
          // animação: ganhou impulso / subiu de nível
          set({
            boostFx: {
              id: uid(),
              username: me?.displayName ?? me?.username ?? "Alguém",
              serverName: srv.name,
              previousLevel: prevLevel,
              newLevel,
            },
          });
          audit(serverId, sessionId, "BOOST", `impulsionou o servidor (${BOOST_COST} impulse)`);
          return null;
        },

        /* tag de clã — máx 5 caracteres, cor e emoji próprios; exibida em qualquer servidor */
        setServerTag: (serverId, tag, color, emoji) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId) return "apenas o dono define a tag";
          const clean = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
          if (clean && (srv.level ?? 0) < 2) return "tag de clã desbloqueia no nível 2 (Clã)";
          const cleanColor = color && /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : undefined;
          const cleanEmoji = (emoji ?? "").trim().slice(0, 4) || undefined;
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId
                ? { ...x, tag: clean || undefined, tagColor: clean ? cleanColor : undefined, tagEmoji: clean ? cleanEmoji : undefined }
                : x
            ),
          }));
          return null;
        },

        /* equipa/desequipa a tag de clã globalmente — a tag equipada aparece em qualquer servidor */
        toggleServerTag: (serverId) => {
          const { sessionId, servers, users } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (!srv.memberIds.includes(sessionId)) return "você não é membro";
          if (!srv.tag) return "este servidor não tem tag definida";
          const me = users.find((u) => u.id === sessionId);
          const next = me?.activeTag === serverId ? null : serverId;
          set((s) => ({
            users: s.users.map((u) =>
              u.id === sessionId ? { ...u, activeTag: next } : u
            ),
          }));
          return null;
        },

        /* painéis admin (owner/dev) */
        adminSetFlag: (targetId, flag, value) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner) return "apenas o owner pode fazer isso";
          if (flag === "isOwner" && !value && targetId === me.id) return "você não pode remover seu próprio owner";
          if (!["isOwner", "isDev", "isAdmin", "vip"].includes(flag)) return "flag inválida";
          set((s) => ({ users: s.users.map((u) => (u.id === targetId ? { ...u, [flag]: value } : u)) }));
          return null;
        },

        adminSetServerLevel: (serverId, level) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner && !me?.isDev) return "sem permissão";
          const lvl = Math.min(SERVER_LEVELS.length - 1, Math.max(0, level | 0));
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId
                ? { ...srv, level: lvl, impulse: Math.min(srv.impulse ?? 0, SERVER_LEVELS[lvl].impulseMax) }
                : srv
            ),
          }));
          return null;
        },

        adminAdjustImpulse: (serverId, delta) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner && !me?.isDev) return "sem permissão";
          set((s) => ({
            servers: s.servers.map((srv) => {
              if (srv.id !== serverId) return srv;
              const lvl = levelInfo(srv.level);
              const next = Math.min(lvl.impulseMax, Math.max(0, (srv.impulse ?? 0) + delta));
              return { ...srv, impulse: next };
            }),
          }));
          return null;
        },

        adminDeleteServer: (serverId) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner) return "apenas o owner pode fazer isso";
          const srv = get().servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          const chIds = new Set(get().channels.filter((c) => c.serverId === serverId).map((c) => c.id));
          set((s) => ({
            servers: s.servers.filter((x) => x.id !== serverId),
            channels: s.channels.filter((c) => c.serverId !== serverId),
            messages: Object.fromEntries(Object.entries(s.messages).filter(([k]) => !chIds.has(k))),
          }));
          return null;
        },

        adminDeleteUser: (targetId) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner) return "apenas o owner pode fazer isso";
          const target = get().users.find((u) => u.id === targetId);
          if (!target) return "usuário não encontrado";
          if (target.isOwner) return "não é possível apagar a conta owner";
          if (targetId === me.id) return "use a exclusão de conta normal";

          const ownedOnly = get().servers.filter((s) => s.ownerId === targetId && s.memberIds.length <= 1).map((s) => s.id);
          const ownedChannels = new Set(get().channels.filter((c) => ownedOnly.includes(c.serverId)).map((c) => c.id));
          set((s) => ({
            users: s.users.filter((u) => u.id !== targetId),
            servers: s.servers
              .filter((srv) => !ownedOnly.includes(srv.id))
              .map((srv) => {
                const memberIds = srv.memberIds.filter((id) => id !== targetId);
                const ownerId = srv.ownerId === targetId ? (memberIds[0] ?? srv.ownerId) : srv.ownerId;
                const memberRoles = Object.fromEntries(Object.entries(srv.memberRoles ?? {}).filter(([k]) => k !== targetId));
                return { ...srv, ownerId, memberIds, bannedIds: srv.bannedIds.filter((id) => id !== targetId), memberRoles };
              }),
            channels: s.channels.filter((c) => !ownedChannels.has(c.id)),
            dms: s.dms
              .filter((d) => !d.memberIds.includes(targetId) || d.memberIds.length > 2)
              .map((d) => ({ ...d, memberIds: d.memberIds.filter((id) => id !== targetId) })),
            messages: Object.fromEntries(Object.entries(s.messages).filter(([k]) => !ownedChannels.has(k))),
            friendRequests: (s.friendRequests ?? []).filter((r) => r.fromId !== targetId && r.toId !== targetId),
            friends: Object.fromEntries(Object.entries(s.friends ?? {}).map(([k, v]) => [k, (v ?? []).filter((id) => id !== targetId)])),
            blockedIds: Object.fromEntries(Object.entries(s.blockedIds ?? {}).map(([k, v]) => [k, (v ?? []).filter((id) => id !== targetId)])),
            mutedIds: Object.fromEntries(Object.entries(s.mutedIds ?? {}).map(([k, v]) => [k, (v ?? []).filter((id) => id !== targetId)])),
            notifications: (s.notifications ?? []).filter((n) => n.userId !== targetId),
          }));
          return null;
        },

        /* give mode — owner/dev dão VIP, coins e impulse para usuários */
        adminGiveVip: (targetId, tier, days) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner && !me?.isDev) return "sem permissão";
          if (!VIP_TIERS.some((t) => t.id === tier)) return "plano VIP inválido";
          const d = Math.max(1, Math.min(3650, Math.floor(days) || 1));
          const until = Date.now() + d * 24 * 60 * 60 * 1000;
          const target = get().users.find((u) => u.id === targetId);
          if (!target) return "usuário não encontrado";
          const info = VIP_TIERS.find((t) => t.id === tier)!;
          const notif: AppNotification = {
            id: uid(), userId: targetId, kind: "vip",
            title: `Você recebeu VIP ${info.name}`,
            body: `Concedido por ${me.displayName} por ${d} dia(s)`, ts: Date.now(), read: false,
          };
          set((s) => ({
            users: s.users.map((u) => (u.id === targetId ? { ...u, vip: true, vipTier: tier, vipUntil: until } : u)),
            notifications: [notif, ...(s.notifications ?? [])].slice(0, 300),
          }));
          return null;
        },

        adminGiveCoins: (targetId, amount) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner && !me?.isDev) return "sem permissão";
          const delta = Math.floor(amount) || 0;
          if (!get().users.some((u) => u.id === targetId)) return "usuário não encontrado";
          set((s) => ({
            users: s.users.map((u) => (u.id === targetId ? { ...u, coins: Math.max(0, (u.coins ?? 0) + delta) } : u)),
          }));
          return null;
        },

        adminGiveImpulse: (targetId, amount) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner && !me?.isDev) return "sem permissão";
          const delta = Math.floor(amount) || 0;
          if (!get().users.some((u) => u.id === targetId)) return "usuário não encontrado";
          set((s) => ({
            users: s.users.map((u) => (u.id === targetId ? { ...u, impulse: Math.max(0, (u.impulse ?? 0) + delta) } : u)),
          }));
          return null;
        },

        /* leitura: limpa contador/indicador do canal e notificações */
        markRead: (channelId) => {
          const { sessionId } = get();
          if (!sessionId) return;
          set((s) => {
            const mine = { ...(s.unread[sessionId] ?? {}) };
            if (mine[channelId]) delete mine[channelId];
            return { unread: { ...s.unread, [sessionId]: mine } };
          });
        },

        /* ---------- Fase 4: enquetes e encaminhamento ---------- */
        createPoll: (channelId, question, options) => {
          const { sessionId } = get();
          if (!sessionId) return "sessão inválida";
          const q = String(question ?? "").trim().slice(0, 200);
          const opts = (options ?? []).map((o) => String(o ?? "").trim().slice(0, 80)).filter(Boolean).slice(0, 10);
          if (!q) return "pergunta vazia";
          if (opts.length < 2) return "mínimo 2 opções";
          const msg: Message = {
            id: uid(), channelId, authorId: sessionId, content: q, ts: Date.now(),
            reactions: [], attachments: [],
            poll: { question: q, options: opts.map((text) => ({ id: uid(), text, votes: [] })) },
          };
          set((s) => ({
            messages: { ...s.messages, [channelId]: [...(s.messages[channelId] ?? []), msg].slice(-500) },
          }));
          return null;
        },

        votePoll: (messageId, optionId) => {
          const { sessionId } = get();
          if (!sessionId) return;
          set((s) => {
            const next: typeof s.messages = {};
            for (const [cid, list] of Object.entries(s.messages)) {
              next[cid] = list.map((m) => {
                if (m.id !== messageId || !m.poll) return m;
                return {
                  ...m,
                  poll: {
                    ...m.poll,
                    options: m.poll.options.map((o) => ({
                      ...o,
                      votes: o.id === optionId
                        ? (o.votes.includes(sessionId) ? o.votes.filter((v) => v !== sessionId) : [...o.votes, sessionId])
                        : o.votes.filter((v) => v !== sessionId),
                    })),
                  },
                };
              });
            }
            return { messages: next };
          });
        },

        forwardMessage: (messageId, targetChannelId) => {
          const { sessionId, messages } = get();
          if (!sessionId) return "sessão inválida";
          const src = Object.values(messages).flat().find((m) => m.id === messageId);
          if (!src) return "mensagem não encontrada";
          if (!messages[targetChannelId]) return "canal inválido";
          const copy: Message = {
            ...src, id: uid(), channelId: targetChannelId, ts: Date.now(),
            forwardedFrom: src.id, readBy: [], pinned: false,
          };
          set((s) => ({
            messages: { ...s.messages, [targetChannelId]: [...(s.messages[targetChannelId] ?? []), copy].slice(-500) },
          }));
          return null;
        },

        /* ---------- Fase 5: moderação ---------- */
        timeoutMember: (serverId, userId, minutes, reason) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId && !hasPerm(srv, sessionId, "kick")) return "sem permissão";
          if (userId === srv.ownerId) return "não é possível punir o dono";
          const mins = Math.max(1, Math.min(10080, Math.floor(Number(minutes) || 0)));
          const expiresAt = Date.now() + mins * 60000;
          const entry: Punishment = {
            id: uid(), userId, modId: sessionId, type: "timeout",
            reason: String(reason ?? "").slice(0, 200), ts: Date.now(),
            durationMs: mins * 60000, expiresAt,
          };
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId
                ? {
                    ...x,
                    timeouts: { ...(x.timeouts ?? {}), [userId]: expiresAt },
                    punishments: [entry, ...(x.punishments ?? [])].slice(0, 300),
                  }
                : x
            ),
          }));
          audit(serverId, sessionId, "TIMEOUT", `silenciou um membro por ${mins} min: ${reason}`);
          return null;
        },

        warnMember: (serverId, userId, reason) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId && !hasPerm(srv, sessionId, "kick")) return "sem permissão";
          const entry: Punishment = {
            id: uid(), userId, modId: sessionId, type: "warn",
            reason: String(reason ?? "").slice(0, 200), ts: Date.now(),
          };
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId ? { ...x, punishments: [entry, ...(x.punishments ?? [])].slice(0, 300) } : x
            ),
          }));
          audit(serverId, sessionId, "WARN", `advertiu um membro: ${reason}`);
          return null;
        },

        clearMessages: (channelId, count) => {
          const { sessionId } = get();
          if (!sessionId) return "sessão inválida";
          const ch = get().channels.find((c) => c.id === channelId);
          const srv = ch ? get().servers.find((s) => s.id === ch.serverId) : undefined;
          if (srv && srv.ownerId !== sessionId && !hasPerm(srv, sessionId, "manageMessages")) return "sem permissão";
          const n = Math.max(1, Math.min(500, Math.floor(Number(count) || 0)));
          set((s) => ({
            messages: { ...s.messages, [channelId]: (s.messages[channelId] ?? []).slice(0, Math.max(0, (s.messages[channelId] ?? []).length - n)) },
          }));
          return null;
        },

        setModeration: (serverId, patch) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId && !hasPerm(srv, sessionId, "manageServer")) return "sem permissão";
          const clean = {
            bannedWords: Array.isArray(patch.bannedWords)
              ? patch.bannedWords.map((w) => String(w).trim().toLowerCase()).filter(Boolean).slice(0, 200)
              : srv.moderation?.bannedWords ?? [],
            blockLinks: patch.blockLinks ?? srv.moderation?.blockLinks ?? false,
            antiSpam: patch.antiSpam ?? srv.moderation?.antiSpam ?? true,
            antiMentionSpam: patch.antiMentionSpam ?? srv.moderation?.antiMentionSpam ?? true,
          };
          set((s) => ({
            servers: s.servers.map((x) => (x.id === serverId ? { ...x, moderation: clean } : x)),
          }));
          return null;
        },

        markMessagesRead: (channelId) => {
          const { sessionId } = get();
          if (!sessionId) return;
          set((s) => {
            const list = s.messages[channelId];
            if (!list) return {};
            let changed = false;
            const next = list.map((m) => {
              if (m.authorId === sessionId || m.system) return m;
              if ((m.readBy ?? []).includes(sessionId)) return m;
              changed = true;
              return { ...m, readBy: [...(m.readBy ?? []), sessionId] };
            });
            return changed ? { messages: { ...s.messages, [channelId]: next } } : {};
          });
        },

        markNotificationsRead: () => {
          const { sessionId } = get();
          if (!sessionId) return;
          set((s) => ({
            notifications: (s.notifications ?? []).map((n) => (n.userId === sessionId ? { ...n, read: true } : n)),
          }));
        },

        clearBoostFx: () => set({ boostFx: null }),

        verifyTwofa: (username) => {
          const q = String(username ?? "").trim().toLowerCase();
          const u = get().users.find((x) => x.username.toLowerCase() === q && x.isOwner);
          if (!u) return "owner não encontrado";
          set((s) => ({
            users: s.users.map((x) => (x.id === u.id ? { ...x, twofaVerified: true } : x)),
          }));
          return null;
        },

        /* 2FA para qualquer usuário */
        enableTwofa: (code) => {
          const { sessionId } = get();
          if (!sessionId) return "sessão inválida";
          const clean = String(code ?? "").trim().toUpperCase();
          if (clean.length < 4) return "código muito curto (mín. 4 caracteres)";
          set((s) => ({
            users: s.users.map((u) =>
              u.id === sessionId ? { ...u, twofaEnabled: true, twofaCode: clean, twofaVerified: true } : u
            ),
          }));
          return null;
        },

        disableTwofa: () => {
          const { sessionId } = get();
          if (!sessionId) return;
          set((s) => ({
            users: s.users.map((u) =>
              u.id === sessionId ? { ...u, twofaEnabled: false, twofaCode: null } : u
            ),
          }));
        },

        verifyTwofaCode: (username, code) => {
          const q = String(username ?? "").trim().toLowerCase();
          const u = get().users.find((x) => x.username.toLowerCase() === q || (x.email ?? "").toLowerCase() === q);
          if (!u) return "usuário não encontrado";
          const clean = String(code ?? "").trim().toUpperCase();
          if (u.twofaEnabled && u.twofaCode) {
            if (clean !== u.twofaCode) return "código 2FA inválido";
            return null;
          }
          if (u.isOwner && u.twofaVerified === false) {
            if (clean !== "ENZO00") return "código 2FA inválido";
            set((s) => ({ users: s.users.map((x) => (x.id === u.id ? { ...x, twofaVerified: true } : x)) }));
            return null;
          }
          return null;
        },

        /* recuperar 2FA pelo Gmail da conta — gera link de reset */
        requestTwofaReset: (email) => {
          const q = String(email ?? "").trim().toLowerCase();
          const u = get().users.find((x) => (x.email ?? "").toLowerCase() === q);
          if (!u) return { ok: true };
          const token = `${uid()}${Math.random().toString(36).slice(2, 10)}`;
          const expires = Date.now() + 30 * 60 * 1000;
          set((s) => ({ pendingResets: { ...s.pendingResets, [`2fa:${u.id}`]: { token, expires } } }));
          const link = `${typeof window !== "undefined" ? window.location.origin : ""}/auth?reset2fa=${token}`;
          return { ok: true, link };
        },

        resetTwofa: (token) => {
          const entry = Object.entries(get().pendingResets).find(
            ([k, r]) => k.startsWith("2fa:") && r.token === token && r.expires > Date.now()
          );
          if (!entry) return "link inválido ou expirado";
          const userId = entry[0].slice(4);
          set((s) => ({
            users: s.users.map((u) =>
              u.id === userId ? { ...u, twofaEnabled: false, twofaCode: null, twofaVerified: true } : u
            ),
            pendingResets: Object.fromEntries(Object.entries(s.pendingResets).filter(([k]) => k !== entry[0])),
          }));
          return null;
        },

        logAudit: (serverId, actorId, action, detail) => audit(serverId, actorId, action, detail),
      };
    
}
