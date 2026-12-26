import express from "express";
import { WebSocketServer, type WebSocket } from "ws";
import { createStore } from "zustand";
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createServer, type Server as HttpServer } from "node:http";
import { coreCreator, hasPerm, canModerate, type State } from "../lib/core.ts";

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
  "prefs.json": ["settings", "mutedIds", "pendingResets", "notifications", "unread"],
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

let saveQueued = false;
let saving = false;

async function saveAllNow() {
  const s = store.getState() as any;
  if (useSupa) {
    const rows = Object.entries(FILES).map(([file, keys]) => ({
      domain: file,
      data: domainPayload(s, keys),
      updated_at: new Date().toISOString(),
    }));
    rows.push({ domain: "tokens.json", data: { tokens }, updated_at: new Date().toISOString() } as any);
    for (const row of rows) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch(`${SUPA_URL}/rest/v1/clutch_state?on_conflict=domain`, {
          method: "POST",
          headers: { ...supaHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify(row),
          signal: ctrl.signal,
        });
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          console.error(`[persist] ${row.domain} HTTP ${res.status}: ${body}`);
        }
      } catch (e: any) {
        console.error(`[persist] ${row.domain}`, e?.message ?? e);
      } finally {
        clearTimeout(t);
      }
    }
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

async function saveAll() {
  if (saving) { saveQueued = true; return; }
  saving = true;
  try {
    do {
      saveQueued = false;
      await saveAllNow();
    } while (saveQueued);
  } finally {
    saving = false;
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
// token stateless assinado (HMAC) — sobrevive a redeploys/restarts sem depender de arquivo
const TOKEN_SECRET = process.env.TOKEN_SECRET || "clutch-v4-stateless-token-secret";
const signToken = (userId: string) => {
  const payload = Buffer.from(userId, "utf8").toString("base64url");
  const sig = createHmac("sha256", TOKEN_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
};
const verifyStateless = (t: string): string | null => {
  const [payload, sig] = t.split(".");
  if (!payload || !sig) return null;
  const expect = createHmac("sha256", TOKEN_SECRET).update(payload).digest("base64url");
  if (expect.length !== sig.length) return null;
  if (!timingSafeEqual(Buffer.from(expect), Buffer.from(sig))) return null;
  try { return Buffer.from(payload, "base64url").toString("utf8") || null; } catch { return null; }
};
const newToken = (userId: string) => {
  const t = signToken(userId);
  tokens[t] = userId;
  saveTokens();
  return t;
};
const userForToken = (t?: string) => {
  if (!t) return null;
  if (tokens[t]) return tokens[t];
  return verifyStateless(t);
};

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

// garante a conta owner nova mesmo com dados antigos persistidos (migra o owner antigo)
{
  const st = store.getState() as any;
  const owner = st.users.find((u: any) => u.isOwner);
  const newPw = hashPassword("blackzxdev");
  if (owner) {
    // 2FA do owner sempre volta ao código ENZO00 (twofaEnabled=false + twofaVerified=false)
    if (owner.twofaEnabled || owner.twofaCode || owner.twofaVerified !== false) {
      store.setState({
        users: st.users.map((u: any) =>
          u.id === owner.id ? { ...u, twofaEnabled: false, twofaCode: null, twofaVerified: false } : u
        ),
      });
    }
    // já migrado? não mexe (preserva 2FA confirmado e senha alterada pelo dono)
    const already = owner.username === "blackzx" && owner.email === "digetto02157@gmail.com";
    if (!already) {
      store.setState({
        users: st.users.map((u: any) =>
          u.id === owner.id
            ? {
                ...u,
                username: "blackzx",
                displayName: "00 - clutch",
                email: "digetto02157@gmail.com",
                password: newPw,
                tag: "0000",
                isOwner: true,
                isDev: true,
                vip: true,
                vipTier: "supremo",
                twofaVerified: false,
              }
            : u
        ),
      });
    }
  } else {
    const id = "blackzx0000";
    store.setState({
      users: [
        ...st.users,
        {
          id, username: "blackzx", displayName: "00 - clutch", email: "digetto02157@gmail.com",
          password: newPw, color: "#f0f0f0", status: "online", bio: "dono do Clutch — acesso total",
          customStatus: "supremo", tags: ["OWNER"], vip: true, vipTier: "supremo", banner: "synthwave",
          bannerUrl: null, avatar: null, gifts: [], accent: "#f0f0f0", tag: "0000",
          createdAt: Date.now(), isOwner: true, isDev: true, twofaVerified: false,
        },
      ],
    });
  }
}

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
  "leaveServer", "createChannel", "updateChannel", "deleteChannel",
  "createCategory", "updateCategory", "deleteCategory", "moveChannel",
  "createPoll", "votePoll", "forwardMessage",
  "timeoutMember", "warnMember", "clearMessages", "setModeration",
  "createInvite", "revokeInvite", "kickMember", "banMember", "unbanMember",
  "createRole", "deleteRole", "toggleMemberRole",
  "setServerNickname",
  "createEvent", "deleteEvent", "toggleEventGoing",
  "boostServer", "setServerTag",
  // perfil/config
  "updateProfile", "updateSettings", "changePassword", "deleteAccount",
  "buyItem", "claimDailyCoins",
  "addEmoji", "deleteEmoji", "logAudit",
  "registerCommands", "clearBotCommands",
  "adminSetFlag", "adminSetServerLevel", "adminAdjustImpulse", "adminDeleteServer", "adminDeleteUser",
  "adminGiveVip", "adminGiveCoins", "adminGiveImpulse",
  "verifyOwnerAccess",
  "markRead", "markNotificationsRead", "clearBoostFx", "toggleServerTag",
  "setRoleBadge", "setRoleEmoji",
  // senha/reset (não precisam de sessão)
  "requestPasswordReset", "resetPassword", "verifyTwofa",
  "verifyTwofaCode", "requestTwofaReset", "resetTwofa",
  "enableTwofa", "disableTwofa",
  // setup de dono (não precisa de sessão — roda antes do login)
  "createOwnerAccount",
]);

// ações que podem rodar sem token (rate limitadas por IP)
const NO_AUTH_ACTIONS = new Set([
  "requestPasswordReset", "resetPassword", "createOwnerAccount",
  "verifyTwofa", "verifyTwofaCode", "requestTwofaReset", "resetTwofa",
]);

// ações cujo retorno string é um ID/código de sucesso (não erro)
const ID_RESULT_ACTIONS = new Set([
  "createServer", "createChannel", "openDm", "createGroupDm", "createInvite", "createCategory",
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
      if (!isMember(srv) || srv.bannedIds.includes(uid)) return "deny";
      if (ch.private && srv.ownerId !== uid) {
        const myRoles = srv.memberRoles?.[uid] ?? [];
        const allowed = (ch.allowedRoleIds ?? []).some((rid: string) => myRoles.includes(rid));
        if (!allowed) return "deny";
      }
      return "ok";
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
    case "createCategory":
    case "updateCategory":
    case "deleteCategory": {
      const srv = memberOf(args[0]);
      return srv && hasPerm(srv, uid, "manageChannels") ? null : deny;
    }
    case "moveChannel": {
      const ch = s.channels.find((c: any) => c.id === args[0]);
      const srv = ch ? srvById(ch.serverId) : undefined;
      return srv && hasPerm(srv, uid, "manageChannels") ? null : deny;
    }
    case "createPoll":
      return channelAccess(args[0]) === "ok" ? null : deny;
    case "forwardMessage": {
      // args[0] = messageId, args[1] = canal destino
      const ctx = messageCtx(args[0]);
      if (!ctx) return deny;
      return channelAccess(ctx.cid) === "ok" && channelAccess(args[1]) === "ok" ? null : deny;
    }
    case "votePoll":
      return null;
    case "timeoutMember":
    case "warnMember": {
      const srv = srvById(args[0]);
      return srv && (srv.ownerId === uid || hasPerm(srv, uid, "kick")) ? null : deny;
    }
    case "clearMessages": {
      const srv = serverOfChannel(args[0]);
      return !srv || srv.ownerId === uid || hasPerm(srv, uid, "manageMessages") ? null : deny;
    }
    case "setModeration": {
      const srv = srvById(args[0]);
      return srv && (srv.ownerId === uid || hasPerm(srv, uid, "manageServer")) ? null : deny;
    }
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
    case "toggleMemberRole": {
      const srv = memberOf(args[0]);
      return srv && hasPerm(srv, uid, "manageRoles") ? null : deny;
    }
    case "joinPublic":
    case "joinByCode":
    case "createServer":
    case "deleteServer": // deleteServer já exige owner internamente
    case "adminSetFlag":
    case "adminSetServerLevel":
    case "adminAdjustImpulse":
    case "adminDeleteServer":
    case "adminDeleteUser":
    case "adminGiveVip":
    case "adminGiveCoins":
    case "adminGiveImpulse": // checagens isOwner/isDev ficam na action
    case "markRead":
    case "markNotificationsRead":
    case "clearBoostFx":
    case "toggleServerTag":
    case "setRoleBadge":
    case "setRoleEmoji": // checagens de permissão ficam na action
    case "buyItem":
    case "claimDailyCoins":
    case "enableTwofa":
    case "disableTwofa":
    case "verifyTwofaCode":
    case "requestTwofaReset":
    case "resetTwofa":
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

    /* ---------- comandos de bot ---------- */
    case "registerCommands": {
      const bot = s.users.find((u: any) => u.id === args[0]);
      if (!bot?.isBot) return deny;
      const u = me();
      if (u?.isOwner || u?.isDev) return null;
      // dono do bot (criador) pode registrar
      if (bot.ownerId && bot.ownerId === uid) return null;
      // ou o próprio bot autenticado
      if (uid === bot.id) return null;
      return deny;
    }
    case "clearBotCommands": {
      const bot = s.users.find((u: any) => u.id === args[0]);
      const u = me();
      if (u?.isOwner || u?.isDev) return null;
      if (bot?.ownerId && bot.ownerId === uid) return null;
      if (uid === args[0]) return null;
      return deny;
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
      return null;

    case "setServerNickname": {
      const me = store.getState().users.find((u) => u.id === uid);
      const srv = store.getState().servers.find((sv: any) => sv.id === actionArgs[0]);
      if (!srv || !me) return "Servidor n?o encontrado";
      const target = String(actionArgs[1] ?? "");
      const can = uid === target || srv.ownerId === uid;
      return can ? null : "Sem permiss?o";
    }
    case "verifyOwnerAccess": {
      const me = store.getState().users.find((u) => u.id === uid);
      return me?.isOwner ? null : "Apenas o owner";
    }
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
  // 2FA ativo na conta (qualquer usuário) ou owner ainda não confirmado → exige o código
  if ((user.twofaEnabled && user.twofaCode) || (user.isOwner && user.twofaVerified === false)) {
    return res.json({ twofa: true, username: user.username });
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

// estado completo — requer autenticação (vaza dados de todos os usuários)
app.get("/api/state", (req, res) => {
  const uid = userForToken(tokenOf(req));
  if (!uid) return res.status(401).json({ error: "não autenticado" });
  const s = store.getState();
  const data: any = {};
  for (const k of DATA_KEYS) data[k] = s[k];
  data.users = pubUsers(s.users);
  res.json({ ...data, me: uid ? pub(s.users.find((u) => u.id === uid) ?? null) : null });
});

// restaura a conta no servidor a partir do token válido + cópia local do usuário
// (sobrevive a wipe de dados em hosts com disco efêmero — ex.: Discloud/Render free)
app.post("/api/restore", (req, res) => {
  const uid = userForToken(tokenOf(req));
  if (!uid) return res.status(401).json({ ok: false, error: "não autenticado" });
  const s = store.getState() as any;
  if (s.users.some((u: any) => u.id === uid)) return res.json({ ok: true, restored: false });
  const u = req.body?.user;
  if (!u || typeof u !== "object" || !u.username) return res.status(400).json({ ok: false, error: "usuário inválido" });
  const restored = {
    ...u,
    id: uid,
    password: typeof u.password === "string" && u.password ? u.password : "",
    createdAt: u.createdAt ?? Date.now(),
  };
  store.setState({ users: [...s.users, restored] } as any);
  res.json({ ok: true, restored: true });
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
  if (name === "createOwnerAccount") {
    const setupSecret = process.env.OWNER_SETUP_SECRET;
    if (!setupSecret || String(actionArgs[1] ?? "") !== setupSecret) {
      return res.status(403).json({ ok: false, error: "Configuração de owner desativada" });
    }
    if (String(actionArgs[0] ?? "").length < 4) {
      return res.json({ ok: false, error: "Senha muito curta (mín. 4 caracteres)" });
    }
    actionArgs[0] = hashPassword(String(actionArgs[0]));
    actionArgs.splice(1, 1);
  }

  if (name === "verifyOwnerAccess" && uid) {
    const me = (store.getState() as any).users.find((u: any) => u.id === uid);
    if (!me?.isOwner) return res.status(403).json({ ok: false, error: "Apenas o owner" });
    const ok = verifyPassword(me.password, String(actionArgs[0] ?? ""));
    if (!ok) return res.status(401).json({ ok: false, error: "Senha incorreta" });
    return res.json({ ok: true });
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
// estado de mídia por sala: channelId -> Map(userId -> { screen })
const voiceMedia = new Map<string, Map<string, { screen: boolean }>>();
// todos os clientes WS conectados (recebem presença de voz mesmo fora de call)
const presenceClients = new Set<WebSocket>();

function presenceSnapshot() {
  const rooms: Record<string, { userId: string; live: boolean }[]> = {};
  for (const [cid, room] of voiceRooms) {
    const media = voiceMedia.get(cid);
    rooms[cid] = [...room.keys()].map((uid) => ({ userId: uid, live: !!media?.get(uid)?.screen }));
  }
  return rooms;
}

function broadcastPresence() {
  const payload = JSON.stringify({ t: "presence", rooms: presenceSnapshot() });
  for (const c of presenceClients) {
    if (c.readyState === c.OPEN) c.send(payload);
  }
}

// anexado a um http.Server externo (ex.: servidor unificado Next+API)
export function attachApi(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  wss.on("connection", (ws) => {
  let roomId: string | null = null;
  let userId: string | null = null;
  presenceClients.add(ws);
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify({ t: "presence", rooms: presenceSnapshot() }));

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
      if (!ch || ch.type !== "voice" || !srv || (!srv.memberIds.includes(authUid) && srv.ownerId !== authUid)) {
        send({ t: "error", error: "canal inválido" });
        return;
      }
      // sai de sala anterior se houver
      if (roomId && voiceRooms.get(roomId)?.get(userId ?? "") === ws) {
        voiceRooms.get(roomId)!.delete(userId!);
        voiceMedia.get(roomId)?.delete(userId!);
        broadcast({ t: "leave", user: userId }, ws);
      }
      roomId = msg.channel as string;
      userId = authUid; // nunca confia no user enviado pelo cliente
      const rid = roomId, uid2 = userId;
      if (!voiceRooms.has(rid)) voiceRooms.set(rid, new Map());
      const room = voiceRooms.get(rid)!;
      room.set(uid2, ws);
      send({ t: "peers", users: [...room.keys()].filter((id) => id !== uid2) });
      broadcast({ t: "join", user: uid2 }, ws);
      broadcastPresence();
      return;
    }

    if (msg.t === "media" && roomId && userId &&
        (msg.kind === "cam" || msg.kind === "screen") && typeof msg.on === "boolean") {
      broadcast({ t: "media", user: userId, kind: msg.kind, on: msg.on }, ws);
      if (msg.kind === "screen") {
        if (!voiceMedia.has(roomId)) voiceMedia.set(roomId, new Map());
        const m = voiceMedia.get(roomId)!;
        const cur = m.get(userId) ?? { screen: false };
        m.set(userId, { ...cur, screen: msg.on });
        broadcastPresence();
      }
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
        voiceMedia.get(roomId)?.delete(userId);
        broadcast({ t: "leave", user: userId }, ws);
        roomId = null; userId = null;
        broadcastPresence();
      }
      return;
    }
  });

  ws.on("close", () => {
    presenceClients.delete(ws);
    if (roomId && userId) {
      voiceRooms.get(roomId)?.delete(userId);
      voiceMedia.get(roomId)?.delete(userId);
      broadcast({ t: "leave", user: userId }, ws);
    }
    broadcastPresence();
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
