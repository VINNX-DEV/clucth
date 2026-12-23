import express from "express";
import { WebSocketServer, type WebSocket } from "ws";
import { createStore } from "zustand";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createServer, type Server as HttpServer } from "node:http";
import { coreCreator, hasPerm, canModerate, uid, type State } from "../lib/core.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "data");
const TOKENS_FILE = join(DATA_DIR, "tokens.json");
const PORT = Number(process.env.PORT ?? 4000);

mkdirSync(DATA_DIR, { recursive: true });

/* ---------- store server-side ---------- */

const store = createStore<State>()(coreCreator as any);

/* ---------- persistência: um arquivo por domínio ---------- */
// auth.json    -> credenciais/perfis (users)
// servers.json -> comunidades, canais, convites, cargos, eventos, auditoria, emojis
// chat.json    -> mensagens e DMs
// social.json  -> amigos, pedidos, bloqueados
// prefs.json   -> configurações, silenciados, resets de senha
const FILES: Record<string, readonly string[]> = {
  "auth.json": ["users"],
  "servers.json": ["servers", "channels", "customEmojis"],
  "chat.json": ["messages", "dms"],
  "social.json": ["friends", "friendRequests", "blockedIds"],
  "prefs.json": ["settings", "mutedIds", "pendingResets"],
};

const DATA_KEYS = Object.values(FILES).flat() as readonly (keyof State)[];

/* ---------- persistência remota: Supabase (Postgres) ----------
 * tabela esperada: clutch_state(domain text pk, data jsonb, updated_at timestamptz)
 * sem SUPABASE_URL/SUPABASE_SERVICE_KEY cai no modo arquivo local (dev)
 */
const SUPA_URL = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
const SUPA_KEY = process.env.SUPABASE_SERVICE_KEY ?? "";
const useSupa = !!(SUPA_URL && SUPA_KEY);

let tokens: Record<string, string> = {}; // token -> userId (carregado após loadAll)

const supaHeaders = {
  apikey: SUPA_KEY,
  Authorization: `Bearer ${SUPA_KEY}`,
  "Content-Type": "application/json",
  // Supabase bloqueia secret keys com User-Agent de browser — forçar UA de servidor
  "User-Agent": "clutch-server/1.0",
};

function domainPayload(s: any, keys: readonly string[]) {
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = s[k];
  return out;
}

async function loadAll(): Promise<Record<string, any>> {
  if (useSupa) {
    const res = await fetch(`${SUPA_URL}/rest/v1/clutch_state?select=domain,data`, { headers: supaHeaders });
    if (!res.ok) throw new Error(`supabase load HTTP ${res.status}`);
    const rows = (await res.json()) as { domain: string; data: any }[];
    return Object.fromEntries(rows.map((r) => [r.domain, r.data]));
  }
  const out: Record<string, any> = {};
  for (const file of Object.keys(FILES)) {
    const path = join(DATA_DIR, file);
    if (!existsSync(path)) continue;
    try {
      out[file] = JSON.parse(readFileSync(path, "utf8"));
    } catch (e) {
      console.error(`[server] falha ao carregar ${file}`, e);
    }
  }
  return out;
}

async function saveAll() {
  const s = store.getState() as any;
  if (useSupa) {
    const rows = Object.entries(FILES).map(([file, keys]) => ({
      domain: file,
      data: domainPayload(s, keys),
      updated_at: new Date().toISOString(),
    }));
    rows.push({ domain: "tokens.json", data: { tokens }, updated_at: new Date().toISOString() });
    const res = await fetch(`${SUPA_URL}/rest/v1/clutch_state`, {
      method: "POST",
      headers: { ...supaHeaders, Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(rows),
    });
    if (!res.ok) throw new Error(`supabase save HTTP ${res.status}: ${await res.text()}`);
    return;
  }
  for (const [file, keys] of Object.entries(FILES)) {
    try {
      writeFileSync(join(DATA_DIR, file), JSON.stringify(domainPayload(s, keys)));
    } catch (e) {
      console.error(`[persist:${file}]`, e);
    }
  }
}

// carrega cada domínio de forma independente (seed só preenche o que faltar)
const loaded = await loadAll();
for (const [file, keys] of Object.entries(FILES)) {
  const data = loaded[file];
  if (!data) continue;
  const patch: Record<string, unknown> = {};
  for (const k of keys) if (data[k] !== undefined) patch[k] = data[k];
  store.setState(patch);
  console.log(`[server] ${file} carregado (${useSupa ? "supabase" : "arquivo"})`);
}
// migração: friends/blockedIds antigos eram arrays globais -> por usuário
{
  const st = store.getState() as any;
  if (Array.isArray(st.friends)) store.setState({ friends: {} });
  if (Array.isArray(st.blockedIds)) store.setState({ blockedIds: {} });
  if (Array.isArray(st.mutedIds)) store.setState({ mutedIds: {} });
}
// garante seed (roda uma vez; setHydrated é idempotente via users.length)
store.getState().setHydrated();

// proteção permanente do owner: e-mails em OWNER_EMAILS SEMPRE têm isOwner/isDev/vip
// — mesmo que as flags sejam removidas, o boot reimpõe (conta de dono nunca se perde)
{
  const ownerEmails = (process.env.OWNER_EMAILS ?? "")
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (ownerEmails.length) {
    const st = store.getState() as any;
    let touched = false;
    const users = st.users.map((u: any) => {
      if (ownerEmails.includes(String(u.email ?? "").trim().toLowerCase()) && !(u.isOwner && u.isDev && u.vip)) {
        touched = true;
        return { ...u, isOwner: true, isDev: true, vip: true };
      }
      return u;
    });
    if (touched) store.setState({ users });
  }
}

await saveAll().catch((e) => console.error("[persist inicial]", e));

let saveTimer: ReturnType<typeof setTimeout> | null = null;
store.subscribe(() => {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveAll().catch((e) => console.error("[persist]", e));
  }, 500);
});

/* ---------- tokens ---------- */

// supabase: tokens já vieram no loadAll (domínio "tokens.json"); local: arquivo
if (useSupa) {
  tokens = (loaded["tokens.json"]?.tokens as Record<string, string>) ?? {};
} else if (existsSync(TOKENS_FILE)) {
  try { tokens = JSON.parse(readFileSync(TOKENS_FILE, "utf8")); } catch { /* ignore */ }
}
function saveTokens() {
  if (useSupa) {
    void fetch(`${SUPA_URL}/rest/v1/clutch_state`, {
      method: "POST",
      headers: { ...supaHeaders, Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{ domain: "tokens.json", data: { tokens }, updated_at: new Date().toISOString() }]),
    }).catch((e) => console.error("[persist:tokens]", e));
    return;
  }
  try { writeFileSync(TOKENS_FILE, JSON.stringify(tokens)); } catch { /* ignore */ }
}
const newToken = (userId: string) => {
  const t = randomBytes(24).toString("hex");
  tokens[t] = userId;
  saveTokens();
  return t;
};
const userForToken = (t?: string) => (t && tokens[t]) || null;

/* ---------- senhas: scrypt (nunca texto puro em disco) ---------- */

const hashPassword = (pw: string) => {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
};

// retorna true se confere; migra hashes legados (texto puro) sob demanda
const verifyPassword = (stored: string | undefined, pw: string): boolean => {
  if (!stored) return false;
  if (!stored.startsWith("scrypt$")) return stored === pw;
  const [, salt, hash] = stored.split("$");
  const candidate = scryptSync(pw, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
};

// migra senhas em texto puro -> hash (roda 1x após o load)
{
  const st = store.getState() as any;
  const legacy = st.users.filter((u: any) => u.password && !u.password.startsWith("scrypt$"));
  if (legacy.length) {
    const ids = new Set(legacy.map((u: any) => u.id));
    store.setState({
      users: st.users.map((u: any) => (ids.has(u.id) ? { ...u, password: hashPassword(u.password) } : u)),
    });
    console.log(`[server] ${legacy.length} senha(s) migrada(s) para scrypt`);
  }
}

// bootstrap da conta owner via env — cria a conta se não existir.
// OWNER_EMAILS já define as flags; OWNER_PASSWORD é obrigatório pra criar
// (a senha nunca fica no código — só na env do Render).
{
  const st = store.getState() as any;
  const ownerEmail = (
    process.env.OWNER_EMAIL ??
    (process.env.OWNER_EMAILS ?? "").split(",")[0] ??
    ""
  ).trim().toLowerCase();
  const ownerPw = process.env.OWNER_PASSWORD ?? "";
  const ownerUsername = (process.env.OWNER_USERNAME ?? "blackxx77").trim().toLowerCase();
  if (ownerEmail && ownerPw) {
    const exists = st.users.some((u: any) => u.email?.toLowerCase() === ownerEmail);
    const nameTaken = st.users.some((u: any) => u.username.toLowerCase() === ownerUsername);
    if (!exists && !nameTaken) {
      const now = Date.now();
      const userId = uid();
      const serverId = uid(), channelId = uid(), voiceId = uid();
      const user = {
        id: userId, username: ownerUsername,
        displayName: process.env.OWNER_NAME ?? "00 CLUCTH",
        email: ownerEmail, password: hashPassword(ownerPw),
        color: "#ffd700", status: "online", bio: "dono do Clutch",
        customStatus: "", tags: ["OWNER"], vip: true, banner: "synthwave",
        bannerUrl: null, avatar: null, gifts: [], accent: "#ffd700",
        impulse: 100, boosts: [], tag: "OWNR",
        createdAt: now, isOwner: true, isDev: true,
      };
      const channel = { id: channelId, serverId, name: "geral", type: "text", topic: "", createdAt: now };
      const voice = { id: voiceId, serverId, name: "sala-de-voz", type: "voice", topic: "", createdAt: now };
      const server = {
        id: serverId, name: "Base do Owner", icon: "crown",
        description: "", banner: "void", ownerId: userId, memberIds: [userId],
        bannedIds: [], channelIds: [channelId, voiceId],
        roles: [{
          id: uid(), name: "ADMIN", color: "#ffd700",
          permissions: ["administrator", "manageServer", "manageChannels", "manageRoles", "kick", "ban", "manageMessages", "mentionEveryone"],
        }],
        memberRoles: {}, invites: [], public: false, events: [], audit: [],
        level: 0, impulse: 0, createdAt: now,
      };
      store.setState({
        users: [...st.users, user],
        channels: [...st.channels, channel, voice],
        servers: [...st.servers, server],
      });
      console.log(`[server] conta owner criada: ${ownerUsername} <${ownerEmail}>`);
    } else if (exists) {
      // conta já existe — o bloco de owner-flags acima garante isOwner/isDev/vip
    }
  }
}

// remove contas/servidores de seed (contas fake de demonstração)
{
  const st = store.getState() as any;
  const SEED_USERS = new Set(["u-nova", "u-glitch", "u-volt", "u-nyx", "u-orion", "u-clutchbot", "blackxxz70000"]);
  const SEED_SERVERS = new Set(["s-nexus", "s-orbita"]);
  const seedUsers = st.users.filter((u: any) => SEED_USERS.has(u.id));
  const seedServers = st.servers.filter((s: any) => SEED_SERVERS.has(s.id));
  if (seedUsers.length || seedServers.length) {
    const seedServerIds = new Set(seedServers.map((s: any) => s.id));
    const seedChannelIds = new Set(
      st.channels.filter((c: any) => seedServerIds.has(c.serverId)).map((c: any) => c.id)
    );
    store.setState({
      users: st.users.filter((u: any) => !SEED_USERS.has(u.id)),
      servers: st.servers
        .filter((s: any) => !seedServerIds.has(s.id))
        .map((s: any) => ({
          ...s,
          memberIds: s.memberIds.filter((id: string) => !SEED_USERS.has(id)),
          bannedIds: (s.bannedIds ?? []).filter((id: string) => !SEED_USERS.has(id)),
        })),
      channels: st.channels.filter((c: any) => !seedChannelIds.has(c.id)),
      messages: Object.fromEntries(
        Object.entries(st.messages ?? {}).filter(([cid]) => !seedChannelIds.has(cid))
      ) as any,
    });
    console.log(`[server] removidos ${seedUsers.length} usuário(s) e ${seedServers.length} servidor(es) de seed`);
  }
}

/* ---------- rate limit simples (em memória) ---------- */

const buckets = new Map<string, number[]>();
const rateOk = (key: string, max: number, windowMs: number): boolean => {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    buckets.set(key, arr);
    return false;
  }
  arr.push(now);
  buckets.set(key, arr);
  return true;
};
const ipOf = (req: express.Request) =>
  (req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() || req.socket.remoteAddress || "?");

/* ---------- helpers ---------- */

const ACTIONS = new Set([
  // amigos
  "sendFriendRequest", "acceptRequest", "declineRequest", "cancelRequest",
  "removeFriend", "blockUser", "unblockUser", "sendGift",
  // dms
  "openDm", "createGroupDm",
  // mensagens
  "sendMessage", "editMessage", "deleteMessage", "toggleReaction",
  "togglePin", "toggleMute",
  // servidores
  "createServer", "deleteServer", "updateServer", "joinByCode", "joinPublic",
  "transferServer",
  "leaveServer", "createChannel", "updateChannel", "deleteChannel",
  "createInvite", "revokeInvite", "kickMember", "banMember", "unbanMember",
  "createRole", "deleteRole", "toggleMemberRole",
  "createEvent", "deleteEvent", "toggleEventGoing",
  "boostServer", "setServerTag", "setRoleEmoji",
  "claimDailyCoins", "buyItem", "recordLogin",
  // perfil/config
  "updateProfile", "updateSettings", "changePassword", "deleteAccount",
  "addEmoji", "deleteEmoji", "logAudit",
  "adminSetFlag", "adminSetServerLevel", "adminAdjustImpulse", "adminDeleteServer",
  // bots da API
  "createBot", "deleteBot", "addBotToServer", "removeBotFromServer",
  // senha/reset (não precisam de sessão)
  "requestPasswordReset", "resetPassword",
]);

// ações que bots (isBot) podem executar via /api/action — resto é negado
const BOT_ACTIONS = new Set([
  "sendMessage", "toggleReaction", "editMessage", "deleteMessage",
]);

// ações que podem rodar sem token (rate limitadas por IP)
const NO_AUTH_ACTIONS = new Set(["requestPasswordReset", "resetPassword"]);

// ações cujo retorno string é um ID/código de sucesso (não erro)
const ID_RESULT_ACTIONS = new Set([
  "createServer", "createChannel", "openDm", "createGroupDm", "createInvite",
]);

/* ---------- autorização ---------- */
// Toda ação exige token válido, exceto NO_AUTH_ACTIONS.
// Retorna mensagem de erro ou null se permitido. Roda com uid já autenticado.

function authorizeAction(name: string, args: any[], uid: string): string | null {
  const s = store.getState() as any;
  const deny = "sem permissão para essa ação";

  const srvById = (id?: string) => s.servers.find((x: any) => x.id === id);
  const serverOfChannel = (cid?: string) => {
    const ch = s.channels.find((c: any) => c.id === cid);
    return ch ? srvById(ch.serverId) : undefined;
  };
  const isMember = (srv: any) => !!srv && (srv.ownerId === uid || srv.memberIds.includes(uid));
  const memberOf = (sid?: string) => {
    const srv = srvById(sid);
    return isMember(srv) ? srv : null;
  };
  const channelAccess = (cid?: string): "ok" | "deny" => {
    const ch = s.channels.find((c: any) => c.id === cid);
    if (ch) {
      const srv = srvById(ch.serverId);
      return isMember(srv) && !srv.bannedIds.includes(uid) ? "ok" : "deny";
    }
    const dm = s.dms.find((d: any) => d.id === cid);
    if (dm) return dm.memberIds.includes(uid) ? "ok" : "deny";
    return "deny";
  };
  const messageCtx = (msgId: string) => {
    for (const [cid, list] of Object.entries(s.messages ?? {}) as [string, any[]][]) {
      const m = list.find((x: any) => x.id === msgId);
      if (m) return { msg: m, cid };
    }
    return null;
  };
  const me = () => s.users.find((u: any) => u.id === uid);

  switch (name) {
    /* ---------- mensagens ---------- */
    case "sendMessage":
      return channelAccess(args[0]) === "ok" ? null : deny;
    case "editMessage":
    case "deleteMessage": {
      const ctx = messageCtx(args[0]);
      if (!ctx) return null;
      if (ctx.msg.authorId === uid) return null;
      const srv = serverOfChannel(ctx.cid);
      return srv && hasPerm(srv, uid, "manageMessages") ? null : deny;
    }
    case "toggleReaction": {
      const ctx = messageCtx(args[0]);
      if (!ctx) return deny;
      return channelAccess(ctx.cid) === "ok" ? null : deny;
    }
    case "togglePin": {
      const ctx = messageCtx(args[0]);
      if (!ctx) return deny;
      if (ctx.msg.authorId === uid) return null;
      const srv = serverOfChannel(ctx.cid);
      return srv && hasPerm(srv, uid, "manageMessages") ? null : deny;
    }
    case "toggleMute":
      return null; // preferência pessoal do próprio usuário

    /* ---------- servidores: ações com serverId em args[0] ---------- */
    case "updateServer":
    case "createEvent":
    case "deleteEvent":
    case "logAudit": {
      const srv = memberOf(args[0]);
      return srv && hasPerm(srv, uid, "manageServer") ? null : deny;
    }
    case "createChannel": {
      const srv = memberOf(args[0]);
      return srv && hasPerm(srv, uid, "manageChannels") ? null : deny;
    }
    case "updateChannel":
    case "deleteChannel": {
      const srv = serverOfChannel(args[0]);
      return isMember(srv) && hasPerm(srv, uid, "manageChannels") ? null : deny;
    }
    case "createInvite":
    case "toggleEventGoing":
    case "boostServer":
    case "setServerTag":
    case "leaveServer":
      return memberOf(args[0]) ? null : deny;
    case "revokeInvite": {
      const srv = memberOf(args[0]);
      return srv && hasPerm(srv, uid, "manageServer") ? null : deny;
    }
    case "kickMember":
    case "banMember":
    case "unbanMember": {
      const srv = srvById(args[0]);
      const target = args[1];
      if (!srv || !canModerate(srv, uid)) return deny;
      if (target === srv.ownerId || target === uid) return deny;
      return null;
    }
    case "createRole":
    case "deleteRole":
    case "toggleMemberRole":
    case "setRoleEmoji": {
      const srv = memberOf(args[0]);
      return srv && hasPerm(srv, uid, "manageRoles") ? null : deny;
    }
    case "joinPublic":
    case "joinByCode":
    case "createServer":
    case "transferServer": // checagem owner/site-admin fica na action
    case "deleteServer": // deleteServer já exige owner internamente
    case "adminSetFlag":
    case "adminSetServerLevel":
    case "adminAdjustImpulse":
    case "adminDeleteServer": // checagens isOwner/isDev ficam na action
      return null;

    /* ---------- emojis ---------- */
    case "addEmoji": {
      const srvId = args[2];
      if (srvId) {
        const srv = memberOf(srvId);
        return srv && hasPerm(srv, uid, "manageServer") ? null : deny;
      }
      const u = me();
      return u?.isOwner || u?.isDev ? null : deny;
    }
    case "deleteEmoji": {
      const emoji = s.customEmojis.find((e: any) => e.id === args[0]);
      if (!emoji) return null;
      if (emoji.serverId) {
        const srv = memberOf(emoji.serverId);
        return srv && hasPerm(srv, uid, "manageServer") ? null : deny;
      }
      const u = me();
      return u?.isOwner || u?.isDev ? null : deny;
    }

    /* ---------- bots da API ---------- */
    case "createBot":
      return null; // qualquer usuário autenticado cria bots
    case "deleteBot": {
      const bot = s.users.find((u: any) => u.id === args[0]);
      if (!bot?.isBot) return deny;
      const u = me();
      return bot.botOwnerId === uid || u?.isOwner || u?.isDev ? null : deny;
    }
    case "addBotToServer":
    case "removeBotFromServer": {
      const srv = memberOf(args[0]);
      const bot = s.users.find((u: any) => u.id === args[1]);
      if (!srv || !bot?.isBot) return deny;
      const isBotOwner = bot.botOwnerId === uid;
      return isBotOwner || hasPerm(srv, uid, "manageServer") ? null : deny;
    }

    /* ---------- amigos / dms / perfil / conta ---------- */
    case "sendFriendRequest":
    case "acceptRequest":
    case "declineRequest":
    case "cancelRequest":
    case "removeFriend":
    case "blockUser":
    case "unblockUser":
    case "sendGift":
    case "openDm":
    case "createGroupDm":
    case "updateSettings":
    case "changePassword":
    case "deleteAccount":
    case "claimDailyCoins":
    case "buyItem":
    case "recordLogin":
      return null;

    case "updateProfile":
      return null; // campos sensíveis são filtrados por whitelist no core

    default:
      return deny;
  }
}

/* ---------- express ---------- */

const app = express();
app.use(express.json({ limit: "50mb" }));

const tokenOf = (req: express.Request) => {
  const h = req.headers.authorization;
  if (h?.startsWith("Bearer ")) return h.slice(7);
  return typeof req.query.token === "string" ? req.query.token : undefined;
};

// health
app.get("/api/health", (_req, res) => res.json({ ok: true, users: store.getState().users.length }));

// usuário público (sem senha)
const pub = (u: any) => {
  if (!u) return u;
  const { password, ...rest } = u;
  return rest;
};
const pubUsers = (users: any[]) => users.map(pub);

// convite público — dados mínimos pra página /invite (sem auth)
app.get("/api/invite/:code", (req, res) => {
  const code = String(req.params.code).toUpperCase();
  const s = store.getState();
  const srv = s.servers.find((x) => x.invites.some((i) => i.code === code));
  if (!srv) return res.status(404).json({ error: "convite inválido" });
  const online = srv.memberIds.filter((id) => s.users.find((u) => u.id === id)?.status !== "offline").length;
  res.json({
    code,
    server: {
      name: srv.name,
      description: srv.description,
      banner: srv.banner,
      logo: srv.logo ?? null,
      memberCount: srv.memberIds.length,
      onlineCount: online,
    },
  });
});

// register
app.post("/api/register", (req, res) => {
  const ip = ipOf(req);
  if (!rateOk(`reg:${ip}`, 5, 60_000)) return res.status(429).json({ error: "muitas tentativas — aguarde um minuto" });
  const { username, displayName, password, email } = req.body ?? {};
  if (!username || !password || !email) return res.status(400).json({ error: "campos obrigatórios" });
  if (String(password).length < 4) return res.status(400).json({ error: "senha muito curta (mín. 4 caracteres)" });
  const prev = store.getState().sessionId;
  const err = store.getState().register(username, displayName ?? "", hashPassword(String(password)), email);
  store.setState({ sessionId: prev });
  if (err) return res.status(409).json({ error: err });
  const user = store.getState().users.find((u) => u.username === username);
  // bootstrap de owner: e-mails em OWNER_EMAILS (separados por vírgula) viram owner+dev no registro
  const ownerEmails = (process.env.OWNER_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (user && ownerEmails.includes(String(email).trim().toLowerCase())) {
    user.isOwner = true;
    user.isDev = true;
    user.vip = true;
    store.setState({ users: [...store.getState().users] });
  }
  const token = newToken(user!.id);
  res.json({ token, user: pub(user) });
});

// login (username ou email)
app.post("/api/login", (req, res) => {
  const ip = ipOf(req);
  if (!rateOk(`login:${ip}`, 10, 60_000)) return res.status(429).json({ error: "muitas tentativas — aguarde um minuto" });
  const { username, password } = req.body ?? {};
  if (!username || !password) return res.status(400).json({ error: "campos obrigatórios" });
  const q = String(username).trim().toLowerCase();
  const s = store.getState() as any;
  const user = s.users.find(
    (u: any) => u.username.toLowerCase() === q || (u.email ?? "").toLowerCase() === q
  );
  if (!user || !verifyPassword(user.password, String(password))) {
    return res.status(401).json({ error: "Credenciais inválidas" });
  }
  // migra senha legada (texto puro) para hash no primeiro login
  if (user.password && !user.password.startsWith("scrypt$")) {
    store.setState({ users: s.users.map((u: any) => (u.id === user.id ? { ...u, password: hashPassword(String(password)) } : u)) });
  }
  const token = newToken(user.id);
  res.json({ token, user: pub(store.getState().users.find((u) => u.id === user.id)) });
});

app.post("/api/logout", (req, res) => {
  const t = tokenOf(req);
  if (t) delete tokens[t];
  saveTokens();
  res.json({ ok: true });
});

/* ---------- bots: gerenciamento (token de usuário comum) ---------- */

// executa uma action do core com o sessionId de um usuário específico
const runActionAs = (uid: string, name: string, args: any[]) => {
  const st = store.getState() as any;
  const prev = st.sessionId;
  store.setState({ sessionId: uid });
  try {
    return st[name](...args);
  } finally {
    store.setState({ sessionId: prev });
  }
};

const authUid = (req: express.Request) => userForToken(tokenOf(req));

// cria um bot — retorna o token de API uma única vez
app.post("/api/bots", (req, res) => {
  const uid = authUid(req);
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  if (!rateOk(`bot:${uid}`, 10, 60_000)) return res.status(429).json({ error: "muitos bots criados — aguarde um minuto" });
  const name = String(req.body?.name ?? "").trim();
  if (!name || name.length > 24) return res.status(400).json({ error: "nome inválido (1-24 caracteres)" });
  const opts = {
    bio: typeof req.body?.bio === "string" ? req.body.bio.slice(0, 200) : undefined,
    avatar: typeof req.body?.avatar === "string" && req.body.avatar.startsWith("data:") ? req.body.avatar.slice(0, 900_000) : null,
    permissions: Array.isArray(req.body?.permissions) ? req.body.permissions.filter((p: any) => typeof p === "string").slice(0, 20) : undefined,
  };
  const botId = runActionAs(uid, "createBot", [name, opts]);
  if (typeof botId !== "string" || !botId) return res.status(500).json({ error: "falha ao criar bot" });
  const token = newToken(botId);
  const bot = (store.getState() as any).users.find((u: any) => u.id === botId);
  res.json({ bot: pub(bot), token });
});

// lista os bots que o usuário criou
app.get("/api/bots", (req, res) => {
  const uid = authUid(req);
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const s = store.getState() as any;
  const bots = s.users
    .filter((u: any) => u.isBot && u.botOwnerId === uid)
    .map((u: any) => ({
      ...pub(u),
      servers: s.servers
        .filter((srv: any) => srv.memberIds.includes(u.id))
        .map((srv: any) => ({ id: srv.id, name: srv.name })),
    }));
  res.json({ bots });
});

// revoga/regenera o token de um bot (dev features)
app.post("/api/bots/:id/token", (req, res) => {
  const uid = authUid(req);
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const s = store.getState() as any;
  const bot = s.users.find((u: any) => u.id === req.params.id);
  if (!bot?.isBot || bot.botOwnerId !== uid) return res.status(403).json({ error: "sem permissão" });
  // revoga tokens antigos do bot
  for (const [t, u] of Object.entries(tokens)) if (u === bot.id) delete tokens[t];
  const token = newToken(bot.id);
  saveTokens();
  res.json({ token });
});

// adiciona o bot a um servidor
app.post("/api/bots/:id/servers", (req, res) => {
  const uid = authUid(req);
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const serverId = String(req.body?.serverId ?? "");
  const err = runActionAs(uid, "addBotToServer", [serverId, req.params.id]);
  if (typeof err === "string" && err) return res.status(403).json({ error: err });
  res.json({ ok: true });
});

// remove o bot de um servidor
app.delete("/api/bots/:id/servers/:serverId", (req, res) => {
  const uid = authUid(req);
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const err = runActionAs(uid, "removeBotFromServer", [req.params.serverId, req.params.id]);
  if (typeof err === "string" && err) return res.status(403).json({ error: err });
  res.json({ ok: true });
});

// exclui o bot (dono ou owner/dev do site)
app.delete("/api/bots/:id", (req, res) => {
  const uid = authUid(req);
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const err = runActionAs(uid, "deleteBot", [req.params.id]);
  if (typeof err === "string" && err) return res.status(403).json({ error: err });
  // revoga todos os tokens do bot
  for (const [t, u] of Object.entries(tokens)) if (u === req.params.id) delete tokens[t];
  saveTokens();
  res.json({ ok: true });
});

// estado completo — requer autenticação (vaza dados de todos os usuários)
app.get("/api/state", (req, res) => {
  const uid = userForToken(tokenOf(req));
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const s = store.getState();
  const data: any = {};
  for (const k of DATA_KEYS) data[k] = s[k];
  data.users = pubUsers(s.users);
  data.pendingResets = {}; // nunca vazar tokens de reset para clientes
  data.voicePresence = Object.fromEntries(
    [...voicePresence.entries()].map(([cid, set]) => [cid, [...set]])
  );
  res.json({ ...data, me: uid ? pub(s.users.find((u) => u.id === uid) ?? null) : null });
});

// actions genéricas — toda ação exige token + autorização por ação
app.post("/api/action", (req, res) => {
  const { name, args = [] } = req.body ?? {};
  if (typeof name !== "string" || !ACTIONS.has(name)) {
    return res.status(400).json({ ok: false, error: "ação desconhecida" });
  }
  const uid = userForToken(tokenOf(req));
  const actionArgs = Array.isArray(args) ? [...args] : [];

  if (!NO_AUTH_ACTIONS.has(name)) {
    if (!uid) return res.status(401).json({ ok: false, error: "não autenticado" });
    if (!rateOk(`act:${uid}`, 120, 60_000)) {
      return res.status(429).json({ ok: false, error: "muitas ações — aguarde um minuto" });
    }
    const authErr = authorizeAction(name, actionArgs, uid);
    if (authErr) return res.status(403).json({ ok: false, error: authErr });
    // bots só podem usar o conjunto restrito de ações — exceto se tiverem cargo
    // com "administrator" em algum servidor (permissão total só naquele servidor)
    const actor = (store.getState() as any).users.find((u: any) => u.id === uid);
    if (actor?.isBot && !BOT_ACTIONS.has(name)) {
      const st = store.getState() as any;
      const botAdmin = st.servers.some(
        (srv: any) =>
          (srv.ownerId === uid || srv.memberIds.includes(uid)) && hasPerm(srv, uid, "administrator")
      );
      if (!botAdmin) {
        return res.status(403).json({ ok: false, error: "bots só podem enviar mensagens e reagir" });
      }
    }
  } else {
    if (!rateOk(`pub:${ipOf(req)}`, 20, 60_000)) {
      return res.status(429).json({ ok: false, error: "muitas tentativas — aguarde um minuto" });
    }
  }

  // transforma senhas antes de chegar na action (core guarda só hash)
  if (name === "changePassword" && uid) {
    const me = (store.getState() as any).users.find((u: any) => u.id === uid);
    if (!me || !verifyPassword(me.password, String(actionArgs[0] ?? ""))) {
      return res.json({ ok: false, error: "Senha atual incorreta" });
    }
    if (String(actionArgs[1] ?? "").length < 4) {
      return res.json({ ok: false, error: "Nova senha muito curta" });
    }
    actionArgs[0] = me.password; // hash armazenado === hash armazenado
    actionArgs[1] = hashPassword(String(actionArgs[1]));
  }
  if (name === "resetPassword") {
    if (String(actionArgs[1] ?? "").length < 4) {
      return res.json({ ok: false, error: "Senha muito curta (mín. 4 caracteres)" });
    }
    actionArgs[1] = hashPassword(String(actionArgs[1]));
  }

  const st = store.getState() as any;
  const fn = st[name];
  if (typeof fn !== "function") return res.status(400).json({ ok: false, error: "ação inválida" });

  const prev = st.sessionId;
  if (uid) store.setState({ sessionId: uid });
  try {
    const result = fn(...actionArgs);
    // ações retornam string = erro; IDs/convites são sucesso (ID_RESULT_ACTIONS)
    const isError =
      typeof result === "string" && result.length > 0 &&
      !ID_RESULT_ACTIONS.has(name) && !/^[A-Z0-9-]{3,24}$/.test(result);
    if (isError) {
      return res.json({ ok: false, error: result });
    }
    return res.json({ ok: true, result: result ?? null });
  } catch (e: any) {
    return res.status(500).json({ ok: false, error: e?.message ?? "erro interno" });
  } finally {
    store.setState({ sessionId: prev });
  }
});

/* ---------- WebSocket: sinalização de voz (mesh WebRTC) ---------- */
// salas por canal de voz: channelId -> Map(userId -> ws)
const voiceRooms = new Map<string, Map<string, WebSocket>>();
// presença de voz compartilhada: channelId -> Set(userId) — exposta via /api/state
const voicePresence = new Map<string, Set<string>>();
const setPresence = (channelId: string | null, userId: string | null, on: boolean) => {
  if (!channelId || !userId) return;
  if (on) {
    if (!voicePresence.has(channelId)) voicePresence.set(channelId, new Set());
    voicePresence.get(channelId)!.add(userId);
  } else {
    const set = voicePresence.get(channelId);
    if (set) { set.delete(userId); if (!set.size) voicePresence.delete(channelId); }
  }
};

// anexado a um http.Server externo (ex.: servidor unificado Next+API)
export function attachApi(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  wss.on("connection", (ws) => {
  let roomId: string | null = null;
  let userId: string | null = null;

  const send = (obj: unknown) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
  };
  const broadcast = (obj: unknown, except?: WebSocket) => {
    const room = roomId ? voiceRooms.get(roomId) : null;
    if (!room) return;
    const msg = JSON.stringify(obj);
    for (const peer of room.values()) {
      if (peer !== except && peer !== ws && peer.readyState === peer.OPEN) peer.send(msg);
    }
  };

  ws.on("message", (raw) => {
    let msg: any;
    try { msg = JSON.parse(String(raw)); } catch { return; }

    if (msg.t === "join" && typeof msg.channel === "string" && typeof msg.user === "string") {
      // autenticação obrigatória: token válido e correspondente ao user
      const authUid = userForToken(typeof msg.token === "string" ? msg.token : undefined);
      if (!authUid || authUid !== msg.user) {
        send({ t: "error", error: "não autenticado" });
        return;
      }
      // canal precisa ser um canal de voz real e o usuário precisa ser membro
      const ch = (store.getState() as any).channels.find((c: any) => c.id === msg.channel);
      const srv = ch
        ? (store.getState() as any).servers.find((x: any) => x.id === ch.serverId)
        : null;
      if (!ch || (ch.type !== "voice" && ch.type !== "stage") || !srv || (!srv.memberIds.includes(authUid) && srv.ownerId !== authUid)) {
        send({ t: "error", error: "canal inválido" });
        return;
      }
      // sai de sala anterior se houver
      if (roomId && voiceRooms.get(roomId)?.get(userId ?? "") === ws) {
        voiceRooms.get(roomId)!.delete(userId!);
        setPresence(roomId, userId, false);
        broadcast({ t: "leave", user: userId }, ws);
      }
      roomId = msg.channel as string;
      userId = authUid; // nunca confia no user enviado pelo cliente
      const rid = roomId, uid2 = userId;
      if (!voiceRooms.has(rid)) voiceRooms.set(rid, new Map());
      const room = voiceRooms.get(rid)!;
      room.set(uid2, ws);
      setPresence(rid, uid2, true);
      send({ t: "peers", users: [...room.keys()].filter((id) => id !== uid2) });
      broadcast({ t: "join", user: uid2 }, ws);
      return;
    }

    if (msg.t === "media" && roomId && userId &&
        (msg.kind === "cam" || msg.kind === "screen") && typeof msg.on === "boolean") {
      broadcast({ t: "media", user: userId, kind: msg.kind, on: msg.on }, ws);
      return;
    }

    if (msg.t === "sig" && roomId && userId && typeof msg.to === "string") {
      const target = voiceRooms.get(roomId)?.get(msg.to);
      if (target && target.readyState === target.OPEN) {
        target.send(JSON.stringify({ t: "sig", from: userId, data: msg.data }));
      }
      return;
    }

    if (msg.t === "leave") {
      if (roomId && userId) {
        voiceRooms.get(roomId)?.delete(userId);
        setPresence(roomId, userId, false);
        broadcast({ t: "leave", user: userId }, ws);
        roomId = null; userId = null;
      }
      return;
    }
  });

  ws.on("close", () => {
    if (roomId && userId) {
      voiceRooms.get(roomId)?.delete(userId);
      setPresence(roomId, userId, false);
      broadcast({ t: "leave", user: userId }, ws);
    }
  });
  });
  return wss;
}

export { app };

/* ---------- execução direta (dev local / standalone) ---------- */
const invokedAsScript =
  !!process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (invokedAsScript) {
  const httpServer = createServer(app);
  attachApi(httpServer);
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[clutch-api] http://localhost:${PORT}`);
    console.log(`[clutch-api] ${store.getState().users.length} usuários, ${store.getState().servers.length} servidores`);
  });
}
