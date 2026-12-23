// @ts-nocheck — núcleo compartilhado app/server; tipos do store vivem em types.ts
import type {
  Attachment,
  AuditEntry,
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
} from "./types";
import { SERVER_LEVELS, levelInfo } from "./levels.ts";
import { DAILY_COINS, DAILY_COOLDOWN_MS, SHOP_ITEMS, SERVER_TEMPLATES } from "./shop.ts";

export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ---------- tokens de reset stateless ---------- */
// sig = hash(userId|exp|segredo) — segredo é o hash da senha do usuário.
// Funciona sem estado persistido e invalida sozinho quando a senha muda.
const signReset = (userId: string, exp: number, secret: string) => {
  let h = 5381;
  const s = `${userId}|${exp}|${secret}`;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
const parseResetToken = (token: string) => {
  const i = token.lastIndexOf(".");
  if (i < 0) return null;
  const j = token.lastIndexOf(".", i - 1);
  if (j < 0) return null;
  const userId = token.slice(0, j);
  const exp = parseInt(token.slice(j + 1, i), 36);
  const sig = token.slice(i + 1);
  if (!userId || !exp || !sig) return null;
  return { userId, exp, sig };
};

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
export const isVipActive = (u: User | undefined | null) =>
  !!u && (!!u.vip || (u.vipCoinsUntil ?? 0) > Date.now());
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
  settings: UserSettings;
  mutedIds: Record<string, string[]>; // userId -> channelIds silenciados
  pendingResets: Record<string, { token: string; expires: number }>; // userId -> reset
  readStamp: Record<string, number>; // channelId -> ts da última leitura (local, por dispositivo)
  voicePresence: Record<string, string[]>; // channelId -> userIds em call (vem do servidor)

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
  sendMessage: (channelId: string, content: string, opts?: { replyTo?: string; attachments?: Attachment[]; id?: string }) => void;
  editMessage: (id: string, content: string) => void;
  deleteMessage: (id: string) => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  togglePin: (messageId: string) => void;
  toggleMute: (channelId: string) => void;

  // servidores
  createServer: (name: string, opts?: { public?: boolean; banner?: string; background?: string; description?: string; logo?: string | null }) => string;
  deleteServer: (id: string) => void;
  transferServer: (id: string, newOwnerId: string) => string | null;
  updateServer: (id: string, patch: Partial<Server>) => void;
  joinByCode: (code: string) => string | null;
  joinPublic: (id: string) => void;
  leaveServer: (id: string) => void;
  createChannel: (serverId: string, name: string, type?: Channel["type"]) => string;
  updateChannel: (id: string, patch: Partial<Channel>) => void;
  deleteChannel: (id: string) => void;
  createInvite: (serverId: string, customCode?: string) => string;
  revokeInvite: (serverId: string, code: string) => void;
  kickMember: (serverId: string, userId: string) => void;
  banMember: (serverId: string, userId: string) => void;
  unbanMember: (serverId: string, userId: string) => void;
  createRole: (serverId: string, name: string, color: string, permissions?: string[]) => void;
  deleteRole: (serverId: string, roleId: string) => void;
  toggleMemberRole: (serverId: string, userId: string, roleId: string) => void;
  createEvent: (serverId: string, ev: Omit<ServerEvent, "id" | "going">) => void;
  deleteEvent: (serverId: string, eventId: string) => void;
  toggleEventGoing: (serverId: string, eventId: string) => void;
  addEmoji: (name: string, url: string, serverId?: string) => string | null;
  deleteEmoji: (id: string) => void;
  adminSetFlag: (targetId: string, flag: "isOwner" | "isDev" | "vip", value: boolean) => string | null;
  boostServer: (serverId: string) => string | null;
  setServerTag: (serverId: string, tag: string) => string | null;
  setRoleEmoji: (serverId: string, roleId: string, emoji: string) => string | null;
  claimDailyCoins: () => string | null;
  buyItem: (itemId: string) => string | null;
  recordLogin: () => void;
  markChannelRead: (channelId: string) => void;
  adminSetServerLevel: (serverId: string, level: number) => string | null;
  adminAdjustImpulse: (serverId: string, delta: number) => string | null;
  adminDeleteServer: (serverId: string) => string | null;
  logAudit: (serverId: string, actorId: string, action: string, detail: string) => void;
  // bots da API
  createBot: (name: string, opts?: { bio?: string; avatar?: string | null; permissions?: string[] }) => string;
  deleteBot: (botId: string) => string | null;
  addBotToServer: (serverId: string, botId: string) => string | null;
  removeBotFromServer: (serverId: string, botId: string) => string | null;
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
  return server.roles.some(
    (r) => ids.includes(r.id) && (r.permissions.includes(perm) || r.permissions.includes("administrator"))
  );
}

export function canModerate(server: Server, userId: string): boolean {
  return hasPerm(server, userId, "kick") || hasPerm(server, userId, "ban") || server.ownerId === userId;
}

const PERMISSION_PRESETS: Record<string, string[]> = {
  ADMIN: ["administrator", "kick", "ban", "manageChannels", "manageRoles", "manageServer", "mentionEveryone", "manageMessages"],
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
    u("blackxxz70000", "blackxxz7", "blackxxz7", "#f0f0f0", "blackzxdev", "online", "dono do Clutch — acesso total", "supremo", ["OWNER"], true, "synthwave", "blackxxz7@clutch.gg", { isOwner: true, isDev: true, vip: true }),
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
        customEmojis: [], mutedIds: {}, pendingResets: {}, readStamp: {}, voicePresence: {},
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
          // token stateless: userId.exp.sig — sig deriva do hash da senha,
          // então não depende de estado persistido e morre ao trocar a senha
          const exp = Date.now() + 30 * 60 * 1000; // 30 min
          const token = `${user.id}.${exp.toString(36)}.${signReset(user.id, exp, user.password)}`;
          set((s) => ({ pendingResets: { ...s.pendingResets, [user.id]: { token, expires: exp } } }));
          const link = `${typeof window !== "undefined" ? window.location.origin : ""}/reset?token=${token}`;
          return { ok: true, link, email: user.email };
        },

        resetPassword: (token, newPw) => {
          const { pendingResets, users } = get();
          let userId: string | null = null;
          // 1) token stateless novo
          const parsed = parseResetToken(token);
          if (parsed && parsed.exp > Date.now()) {
            const u = users.find((x) => x.id === parsed.userId);
            if (u && signReset(u.id, parsed.exp, u.password) === parsed.sig) userId = u.id;
          }
          // 2) fallback: tokens antigos guardados em pendingResets
          if (!userId) {
            const entry = Object.entries(pendingResets).find(
              ([, r]) => r.token === token && r.expires > Date.now()
            );
            if (entry) userId = entry[0];
          }
          if (!userId) return "Link inválido ou expirado";
          if (newPw.length < 4) return "Senha muito curta (mín. 4 caracteres)";
          set({
            users: users.map((u) => (u.id === userId ? { ...u, password: newPw } : u)),
            pendingResets: Object.fromEntries(Object.entries(pendingResets).filter(([k]) => k !== userId)),
          });
          return null;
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
            "displayName", "bio", "customStatus", "tags",
            "banner", "bannerUrl", "accent", "status", "avatar",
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
          if (!(get().friends[sessionId] ?? []).includes(toId)) return "só é possível presentear amigos";
          const gift: import("./types").GiftEntry = { id: uid(), giftId, fromId: sessionId, ts: Date.now() };
          set((s) => ({
            users: s.users.map((u) => (u.id === toId ? { ...u, gifts: [...(u.gifts ?? []), gift] } : u)),
          }));
          return null;
        },

        /* dms */
        openDm: (userId) => {
          const { dms, sessionId } = get();
          const existing = dms.find(
            (d) => !d.name && d.memberIds.length === 2 && d.memberIds.includes(userId) && d.memberIds.includes(sessionId!)
          );
          if (existing) return existing.id;
          const dm: DmChannel = { id: uid(), memberIds: [sessionId!, userId], name: null, createdAt: Date.now() };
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
        sendMessage: (channelId, rawContent, opts) => {
          const { sessionId, dms, channels, servers } = get();
          if (!sessionId || (!rawContent.trim() && !opts?.attachments?.length)) return;
          // canal de avisos: só quem tem manageMessages (ou dono) posta
          const ch = channels.find((c) => c.id === channelId);
          if (ch?.type === "announcement") {
            const srv = servers.find((s) => s.id === ch.serverId);
            if (!hasPerm(srv, sessionId, "manageMessages")) return;
          }
          // parsing de menções: @username / @displayName / @everyone|@all
          const content = rawContent.trim();
          let mentions: string[] | undefined;
          let everyone = false;
          if (content.includes("@")) {
            const lower = content.toLowerCase();
            if (/@(everyone|all)\b/.test(lower)) everyone = true;
            // escopo: membros do servidor do canal ou participantes da DM
            let scopeIds: string[] | null = null;
            if (ch) {
              const srv = servers.find((s) => s.id === ch.serverId);
              scopeIds = srv?.memberIds ?? null;
            } else {
              const dm = dms.find((d) => d.id === channelId);
              scopeIds = dm?.memberIds ?? null;
            }
            const pool = get().users.filter((u) => !scopeIds || scopeIds.includes(u.id));
            const found = new Set<string>();
            for (const m of content.matchAll(/@([\w.À-ÿ-]{2,32})/g)) {
              const q = m[1].toLowerCase();
              const hit = pool.find(
                (u) =>
                  u.username.toLowerCase() === q ||
                  u.displayName.toLowerCase() === q ||
                  (u.tag && `${u.username}#${u.tag}`.toLowerCase() === q)
              );
              if (hit) found.add(hit.id);
            }
            if (found.size) mentions = [...found];
          }
          // @everyone exige permissão mentionEveryone no servidor
          if (everyone && ch) {
            const srv = servers.find((s) => s.id === ch.serverId);
            if (srv && !hasPerm(srv, sessionId, "mentionEveryone")) everyone = false;
          }
          // responder mensagem de alguém também marca o autor original
          if (opts?.replyTo) {
            const orig = (get().messages[channelId] ?? []).find((m) => m.id === opts.replyTo);
            if (orig && orig.authorId !== sessionId) {
              mentions = [...new Set([...(mentions ?? []), orig.authorId])];
            }
          }
          const msg: Message = {
            id: opts?.id ?? uid(), channelId, authorId: sessionId,
            content, ts: Date.now(),
            replyTo: opts?.replyTo, reactions: [], attachments: opts?.attachments ?? [],
            mentions, everyone: everyone || undefined,
          };
          set((s) => ({
            messages: {
              ...s.messages,
              [channelId]: [...(s.messages[channelId] ?? []), msg].slice(-500),
            },
            // ganha clutch impulse por atividade
            users: s.users.map((u) =>
              u.id === sessionId ? { ...u, impulse: Math.min(IMPULSE_CAP, (u.impulse ?? 0) + IMPULSE_PER_MSG) } : u
            ),
          }));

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

        /* transfere posse — dono do servidor OU owner/dev do site */
        transferServer: (id, newOwnerId) => {
          const { sessionId, users, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === id);
          if (!srv) return "servidor não encontrado";
          const me = users.find((u) => u.id === sessionId);
          const isSiteAdmin = !!me?.isOwner || !!me?.isDev;
          if (srv.ownerId !== sessionId && !isSiteAdmin) return "sem permissão";
          if (!srv.memberIds.includes(newOwnerId)) return "novo dono precisa ser membro";
          if (newOwnerId === srv.ownerId) return "já é o dono";
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === id
                ? {
                    ...x,
                    ownerId: newOwnerId,
                    memberRoles: {
                      ...x.memberRoles,
                      // garante cargo ADMIN pro novo dono e pro antigo (se era outro)
                      [newOwnerId]: [...new Set([...(x.memberRoles[newOwnerId] ?? []), x.roles.find((r) => r.name === "ADMIN")?.id ?? ""])].filter(Boolean),
                    },
                  }
                : x
            ),
          }));
          audit(id, sessionId, "TRANSFER", `transferiu posse para ${users.find((u) => u.id === newOwnerId)?.displayName ?? newOwnerId}`);
          return null;
        },

        updateServer: (id, patch) => {
          const { sessionId } = get();
          // whitelist: impede takeover (ownerId/memberIds/bannedIds/roles não podem vir no patch)
          const ALLOWED: (keyof Server)[] = ["name", "description", "banner", "background", "logo", "public"];
          const safe = Object.fromEntries(
            Object.entries(patch).filter(([k]) => ALLOWED.includes(k as keyof Server))
          ) as Partial<Server>;
          set((s) => ({
            servers: s.servers.map((srv) => (srv.id === id ? { ...srv, ...safe } : srv)),
          }));
          audit(id, sessionId!, "UPDATE_SERVER", `editou o servidor`);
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

        createChannel: (serverId, name, type = "text") => {
          const channel: Channel = { id: uid(), serverId, name, type, topic: "", createdAt: Date.now() };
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
          // whitelist: name/topic apenas (serverId/type não podem ser sobrescritos)
          const safe = Object.fromEntries(
            Object.entries(patch).filter(([k]) => k === "name" || k === "topic")
          ) as Partial<Channel>;
          set((s) => ({ channels: s.channels.map((c) => (c.id === id ? { ...c, ...safe } : c)) }));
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

        createInvite: (serverId, customCode) => {
          const srv = get().servers.find((s) => s.id === serverId);
          if (!srv) return "Servidor não encontrado — sincronize e tente novamente";
          const wanted = (customCode ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
          if (customCode !== undefined && wanted.length < 3) return "Código deve ter ao menos 3 caracteres";
          // código bonito por padrão: SLUG-DO-SERVIDOR-XXXX
          const slug = (srv?.name ?? "CLUTCH")
            .normalize("NFD").replace(/[̀-ͯ]/g, "")
            .toUpperCase().replace(/[^A-Z0-9]/g, "")
            .slice(0, 12) || "CLUTCH";
          const code = wanted || `${slug}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          if (srv?.invites.some((i) => i.code === code)) return "Esse código de convite já existe";
          const invite: Invite = { code, createdBy: get().sessionId!, uses: 0, maxUses: null, createdAt: Date.now() };
          set((s) => ({
            servers: s.servers.map((srv) => (srv.id === serverId ? { ...srv, invites: [...srv.invites, invite] } : srv)),
          }));
          audit(serverId, get().sessionId!, "CREATE_INVITE", `criou convite ${code}`);
          return code;
        },

        revokeInvite: (serverId, code) => {
          set((s) => ({
            servers: s.servers.map((srv) =>
              srv.id === serverId ? { ...srv, invites: srv.invites.filter((i) => i.code !== code) } : srv
            ),
          }));
        },

        /* ---------- bots da API ---------- */
        createBot: (name, opts) => {
          const { sessionId, users } = get();
          if (!sessionId) return "não autenticado";
          const clean = name.trim().slice(0, 24) || "ClutchBot";
          let username = clean.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 20) || "bot";
          // username único
          let candidate = username;
          let n = 2;
          while (users.some((u) => u.username === candidate)) candidate = `${username}${n++}`;
          const bot: User = {
            id: uid(), username: candidate, displayName: clean, email: "",
            color: pickColor(), password: "", status: "online",
            bio: opts?.bio?.trim().slice(0, 200) || "bot criado via API do Clutch", customStatus: "",
            tags: ["BOT", "APPLICATION"], vip: false, banner: "void",
            avatar: opts?.avatar ?? null,
            isBot: true, botOwnerId: sessionId,
            botPerms: Array.isArray(opts?.permissions) ? opts!.permissions!.filter((p) => typeof p === "string").slice(0, 20) : [],
            tag: makeTag(candidate, Date.now()), createdAt: Date.now(),
          };
          set((s) => ({ users: [...s.users, bot] }));
          return bot.id;
        },

        deleteBot: (botId) => {
          const { sessionId, users, servers } = get();
          const bot = users.find((u) => u.id === botId);
          if (!bot?.isBot) return "bot não encontrado";
          const me = users.find((u) => u.id === sessionId);
          if (bot.botOwnerId !== sessionId && !me?.isOwner && !me?.isDev) return "sem permissão";
          set((s) => ({
            users: s.users.filter((u) => u.id !== botId),
            servers: s.servers.map((srv) => ({
              ...srv,
              memberIds: srv.memberIds.filter((m) => m !== botId),
              bannedIds: srv.bannedIds.filter((b) => b !== botId),
            })),
          }));
          return null;
        },

        addBotToServer: (serverId, botId) => {
          const { sessionId, users, servers } = get();
          const srv = servers.find((s) => s.id === serverId);
          const bot = users.find((u) => u.id === botId);
          if (!srv) return "servidor não encontrado";
          if (!bot?.isBot) return "bot não encontrado";
          if (!srv.memberIds.includes(sessionId!) && srv.ownerId !== sessionId) return "sem permissão";
          const isBotOwner = bot.botOwnerId === sessionId;
          if (!isBotOwner && !hasPerm(srv, sessionId, "manageServer")) return "sem permissão";
          if (srv.memberIds.includes(botId)) return "bot já está no servidor";
          if (srv.bannedIds.includes(botId)) return "bot está banido do servidor";
          // cargo próprio do bot com as permissões definidas na criação
          const botPerms = bot.botPerms ?? [];
          const botRole = botPerms.length
            ? { id: uid(), name: `BOT-${bot.displayName.slice(0, 12)}`, color: "#a78bfa", permissions: botPerms }
            : null;
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId
                ? {
                    ...x,
                    memberIds: [...x.memberIds, botId],
                    roles: botRole ? [...x.roles, botRole] : x.roles,
                    memberRoles: botRole
                      ? { ...x.memberRoles, [botId]: [...(x.memberRoles[botId] ?? []), botRole.id] }
                      : x.memberRoles,
                  }
                : x
            ),
          }));
          audit(serverId, sessionId!, "BOT_ADD", `adicionou bot ${bot.displayName}`);
          return null;
        },

        removeBotFromServer: (serverId, botId) => {
          const { sessionId, users, servers } = get();
          const srv = servers.find((s) => s.id === serverId);
          const bot = users.find((u) => u.id === botId);
          if (!srv) return "servidor não encontrado";
          if (!srv.memberIds.includes(sessionId!) && srv.ownerId !== sessionId) return "sem permissão";
          const isBotOwner = bot?.botOwnerId === sessionId;
          if (!isBotOwner && !hasPerm(srv, sessionId, "manageServer")) return "sem permissão";
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id === serverId ? { ...x, memberIds: x.memberIds.filter((m) => m !== botId) } : x
            ),
          }));
          audit(serverId, sessionId!, "BOT_REMOVE", `removeu bot ${bot?.displayName ?? botId}`);
          return null;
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

        /* boost de servidor — estilo Nitro: gasta impulse pessoal, sobe nível do server */
        boostServer: (serverId) => {
          const { sessionId, users, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (!srv.memberIds.includes(sessionId)) return "você não é membro";
          const me = users.find((u) => u.id === sessionId);
          if ((me?.impulse ?? 0) < BOOST_COST) return `impulse insuficiente (precisa de ${BOOST_COST})`;
          // VIP ativo: limite de 2 servidores impulsionados
          if (isVipActive(me) && (me?.boosts?.length ?? 0) >= 2) {
            return "VIP permite impulsionar no máximo 2 servidores";
          }
          const lvl = levelInfo(srv.level);
          if ((srv.level ?? 0) >= SERVER_LEVELS.length - 1 && (srv.impulse ?? 0) >= lvl.impulseMax) {
            return "servidor já está no nível máximo";
          }
          set((s) => ({
            users: s.users.map((u) =>
              u.id === sessionId
                ? { ...u, impulse: (u.impulse ?? 0) - BOOST_COST, boosts: [...new Set([...(u.boosts ?? []), serverId])] }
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
              const cap = SERVER_LEVELS[level].impulseMax;
              return { ...x, level, impulse: Math.min(impulse, cap) };
            }),
          }));
          audit(serverId, sessionId, "BOOST", `impulsionou o servidor (${BOOST_COST} impulse)`);
          return null;
        },

        /* tag de clã — máx 5 caracteres, desbloqueia no nível 2+ */
        setServerTag: (serverId, tag) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (srv.ownerId !== sessionId) return "apenas o dono define a tag";
          const clean = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
          if (clean && (srv.level ?? 0) < 2) return "tag de clã desbloqueia no nível 2 (Clã)";
          // tag é única globalmente — nenhum outro servidor pode usar a mesma
          if (clean && get().servers.some((x) => x.id !== serverId && x.tag?.toUpperCase() === clean)) {
            return `a tag [${clean}] já está em uso por outro servidor`;
          }
          set((s) => ({ servers: s.servers.map((x) => (x.id === serverId ? { ...x, tag: clean || undefined } : x)) }));
          return null;
        },

        /* emoji personalizado ao lado do nome do cargo — nível 3 (Império) */
        setRoleEmoji: (serverId, roleId, emoji) => {
          const { sessionId, servers } = get();
          if (!sessionId) return "sessão inválida";
          const srv = servers.find((s) => s.id === serverId);
          if (!srv) return "servidor não encontrado";
          if (!hasPerm(srv, sessionId, "manageRoles") && srv.ownerId !== sessionId) return "sem permissão";
          if ((srv.level ?? 0) < 3) return "emoji de cargo desbloqueia no nível 3 (Império)";
          const clean = emoji.trim().slice(0, 8);
          set((s) => ({
            servers: s.servers.map((x) =>
              x.id !== serverId ? x : { ...x, roles: x.roles.map((r) => (r.id === roleId ? { ...r, emoji: clean || undefined } : r)) }
            ),
          }));
          audit(serverId, sessionId, "ROLE_EMOJI", `definiu emoji do cargo`);
          return null;
        },

        /* ---------- clutch coins / loja ---------- */
        markChannelRead: (channelId) => {
          const msgs = get().messages[channelId] ?? [];
          const latest = msgs.length ? msgs[msgs.length - 1].ts : Date.now();
          set((s) => ({ readStamp: { ...s.readStamp, [channelId]: latest } }));
        },

        claimDailyCoins: () => {
          const { sessionId, users } = get();
          if (!sessionId) return "Faça login";
          const me = users.find((u) => u.id === sessionId);
          if (!me) return "usuário não encontrado";
          const now = Date.now();
          if ((me.lastDailyTs ?? 0) + DAILY_COOLDOWN_MS > now) {
            const waitH = Math.ceil(((me.lastDailyTs ?? 0) + DAILY_COOLDOWN_MS - now) / 3600000);
            return `volte em ~${waitH}h para resgatar de novo`;
          }
          set((s) => ({
            users: s.users.map((u) =>
              u.id === sessionId ? { ...u, coins: (u.coins ?? 0) + DAILY_COINS, lastDailyTs: now } : u
            ),
          }));
          return null;
        },

        // fidelidade de login — bônus de coins por dias consecutivos
        recordLogin: () => {
          const { sessionId, users } = get();
          if (!sessionId) return;
          const today = new Date().toDateString();
          const yesterday = new Date(Date.now() - 86400000).toDateString();
          set((s) => ({
            users: s.users.map((u) => {
              if (u.id !== sessionId || u.isBot) return u;
              if (u.lastLoginDay === today) return u;
              const streak = u.lastLoginDay === yesterday ? (u.loginStreak ?? 0) + 1 : 1;
              const bonus = Math.min(50 + streak * 25, 300);
              return {
                ...u,
                loginStreak: streak,
                lastLoginDay: today,
                coins: (u.coins ?? 0) + bonus,
              };
            }),
          }));
        },

        buyItem: (itemId) => {
          const { sessionId, users } = get();
          if (!sessionId) return "Faça login";
          const me = users.find((u) => u.id === sessionId);
          if (!me) return "usuário não encontrado";
          const item = SHOP_ITEMS.find((i) => i.id === itemId);
          if (!item) return "item não encontrado";
          if ((me.coins ?? 0) < item.cost) return `coins insuficientes (precisa de ${item.cost})`;
          const now = Date.now();
          if (item.kind === "vip") {
            const base = Math.max(now, me.vipCoinsUntil ?? 0);
            set((s) => ({
              users: s.users.map((u) =>
                u.id === sessionId
                  ? { ...u, coins: (u.coins ?? 0) - item.cost, vipCoinsUntil: base + (item.vipDays ?? 1) * 86400000 }
                  : u
              ),
            }));
            return null;
          }
          if (item.kind === "decoration") {
            set((s) => ({
              users: s.users.map((u) =>
                u.id === sessionId
                  ? {
                      ...u,
                      coins: (u.coins ?? 0) - item.cost,
                      decorations: [...new Set([...(u.decorations ?? []), item.id])],
                      ...(item.frame ? { frame: item.id } : {}),
                      ...(item.nameEffect ? { nameEffect: item.id } : {}),
                    }
                  : u
              ),
            }));
            return null;
          }
          // template de servidor -> cria servidor pronto com cargos/canais
          const tpl = item.templateId ? SERVER_TEMPLATES[item.templateId] : null;
          if (!tpl) return "template inválido";
          const serverId = uid();
          const roleIds = tpl.roles.map(() => uid());
          const channels: Channel[] = tpl.channels.map((c) => ({
            id: uid(), serverId, name: c.name, type: c.type, topic: c.topic, createdAt: now,
          }));
          const server: Server = {
            id: serverId, name: `${tpl.name} de ${me.displayName}`,
            icon: pickIcon(), description: tpl.description, banner: pickBanner(),
            ownerId: sessionId, memberIds: [sessionId], bannedIds: [],
            channelIds: channels.map((c) => c.id),
            roles: tpl.roles.map((r, i) => ({ id: roleIds[i], name: r.name, color: r.color, emoji: r.emoji, permissions: r.permissions })),
            memberRoles: {}, invites: [], public: false, level: 0, impulse: 0,
            events: [], audit: [], createdAt: now,
          };
          set((s) => ({
            users: s.users.map((u) => (u.id === sessionId ? { ...u, coins: (u.coins ?? 0) - item.cost } : u)),
            channels: [...s.channels, ...channels],
            servers: [...s.servers, server],
          }));
          audit(serverId, sessionId, "BUY_TEMPLATE", `comprou o template ${tpl.name} (${item.cost} coins)`);
          return null;
        },

        /* painéis admin (owner/dev) */
        adminSetFlag: (targetId, flag, value) => {
          const me = get().users.find((u) => u.id === get().sessionId);
          if (!me?.isOwner) return "apenas o owner pode fazer isso";
          if (flag === "isOwner" && !value && targetId === me.id) return "você não pode remover seu próprio owner";
          if (!["isOwner", "isDev", "vip"].includes(flag)) return "flag inválida";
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

        logAudit: (serverId, actorId, action, detail) => audit(serverId, actorId, action, detail),
      };
    
}
