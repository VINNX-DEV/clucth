"use client";

import { useEffect, useState } from "react";
import { useStore, publicId } from "@/lib/store";
import { api } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import { Bot, BookOpen, Code2, Copy, KeyRound, Plus, RefreshCw, Terminal, Trash2 } from "lucide-react";
import { Modal } from "./Modals";

const inputCls = "neon-input w-full rounded-lg px-4 py-2.5 font-body text-base text-ink";

function CopyBtn({ text, label = "copiar" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setOk(true); setTimeout(() => setOk(false), 1500); }}
      className="btn-ghost shrink-0 rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
    >
      {ok ? "copiado!" : <><Copy size={10} className="mr-1 inline" />{label}</>}
    </button>
  );
}

type Lang = "js" | "python" | "java" | "csharp" | "go" | "php" | "ruby" | "curl";
const LANGS: { id: Lang; label: string }[] = [
  { id: "js", label: "JavaScript (Node)" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "csharp", label: "C#" },
  { id: "go", label: "Go" },
  { id: "php", label: "PHP" },
  { id: "ruby", label: "Ruby" },
  { id: "curl", label: "cURL" },
];

const QUICKSTART: Record<Lang, string> = {
  js: `// Node 18+ (fetch nativo)
const BASE = "https://SEU-DOMINIO";
const TOKEN = "TOKEN_DO_BOT";

async function api(name, args = []) {
  const r = await fetch(\`\${BASE}/api/action\`, {
    method: "POST",
    headers: { "Authorization": \`Bearer \${TOKEN}\`, "Content-Type": "application/json" },
    body: JSON.stringify({ name, args })
  });
  const data = await r.json();
  if (!r.ok || data.ok === false) throw new Error(data.error || r.status);
  return data.result;
}

async function main() {
  const state = await fetch(\`\${BASE}/api/state\`, {
    headers: { "Authorization": \`Bearer \${TOKEN}\` }
  }).then(r => r.json());
  const channelId = state.channels[0].id; // pegue o canal desejado

  await api("sendMessage", [channelId, "OlÃ¡! Sou um bot ðŸ¤–", {
    embeds: [{
      title: "Bem-vindo!",
      description: "Mensagem enviada pela **API de bots** do Clutch.",
      color: "#58d6ff",
      footer: { text: "Clutch Bot API" },
      timestamp: Date.now()
    }],
    components: [{
      type: "action_row",
      components: [
        { type: "button", style: "primary", label: "Confirmar", customId: "confirmar" },
        { type: "button", style: "link", label: "Abrir site", url: "https://SEU-DOMINIO" }
      ]
    }]
  }]);
  console.log("enviado!");
}
main().catch(console.error);`,
  python: `# pip install requests
import requests

BASE = "https://SEU-DOMINIO"
TOKEN = "TOKEN_DO_BOT"
H = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}

def action(name, args=None):
    r = requests.post(f"{BASE}/api/action", headers=H, json={"name": name, "args": args or []})
    data = r.json()
    if not r.ok or data.get("ok") is False:
        raise Exception(data.get("error", r.status_code))
    return data.get("result")

# descobrir canais
state = requests.get(f"{BASE}/api/state", headers=H).json()
channel_id = state["channels"][0]["id"]

# enviar embed + botÃ£o
action("sendMessage", [channel_id, "OlÃ¡! Sou um bot ðŸ¤–", {
    "embeds": [{
        "title": "Bem-vindo!",
        "description": "Mensagem enviada pela **API de bots** do Clutch.",
        "color": "#58d6ff",
        "footer": {"text": "Clutch Bot API"}
    }],
    "components": [{
        "type": "action_row",
        "components": [
            {"type": "button", "style": "primary", "label": "Confirmar", "customId": "confirmar"},
            {"type": "button", "style": "link", "label": "Abrir site", "url": "https://SEU-DOMINIO"}
        ]
    }]
}])
print("enviado!")`,
  java: `// Java 11+ (HttpClient nativo) - use uma lib JSON como Gson/Jackson no projeto real
import java.net.URI;
import java.net.http.*;

public class Bot {
  static final String BASE = "https://SEU-DOMINIO";
  static final String TOKEN = "TOKEN_DO_BOT";
  static final HttpClient C = HttpClient.newHttpClient();

  static String post(String path, String json) throws Exception {
    var req = HttpRequest.newBuilder(URI.create(BASE + path))
      .header("Authorization", "Bearer " + TOKEN)
      .header("Content-Type", "application/json")
      .POST(HttpRequest.BodyPublishers.ofString(json)).build();
    return C.send(req, HttpResponse.BodyHandlers.ofString()).body();
  }

  public static void main(String[] args) throws Exception {
    String body = "{\\"name\\":\\"sendMessage\\",\\"args\\":[\\"ID_DO_CANAL\\",\\"OlÃ¡! Sou um bot ðŸ¤–\\",{\\"embeds\\":[{\\"title\\":\\"Bem-vindo!\\",\\"description\\":\\"Enviado pela API do Clutch\\",\\"color\\":\\"#58d6ff\\"}],\\"components\\":[{\\"type\\":\\"action_row\\",\\"components\\":[{\\"type\\":\\"button\\",\\"style\\":\\"primary\\",\\"label\\":\\"Confirmar\\",\\"customId\\":\\"confirmar\\"}]}]}]}";
    System.out.println(post("/api/action", body));
  }
}`,
  csharp: `// .NET 6+ (Console App)
using System.Net.Http.Headers;
using System.Text;

var baseUrl = "https://SEU-DOMINIO";
var token = "TOKEN_DO_BOT";
using var http = new HttpClient();
http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

async Task<string> Action(string name, string argsJson) {
  var json = $"{{\\"name\\":\\"{name}\\",\\"args\\":{argsJson}}}";
  var res = await http.PostAsync($"{baseUrl}/api/action",
    new StringContent(json, Encoding.UTF8, "application/json"));
  return await res.Content.ReadAsStringAsync();
}

// enviar embed + botÃ£o
var args = "[\\"ID_DO_CANAL\\",\\"OlÃ¡! Sou um bot ðŸ¤–\\",{\\"embeds\\":[{\\"title\\":\\"Bem-vindo!\\",\\"description\\":\\"Enviado pela API do Clutch\\",\\"color\\":\\"#58d6ff\\"}],\\"components\\":[{\\"type\\":\\"action_row\\",\\"components\\":[{\\"type\\":\\"button\\",\\"style\\":\\"success\\",\\"label\\":\\"OK\\",\\"customId\\":\\"ok\\"}]}]}]";
Console.WriteLine(await Action("sendMessage", args));`,
  go: `package main

import (
  "bytes"
  "fmt"
  "io"
  "net/http"
)

const base = "https://SEU-DOMINIO"
const token = "TOKEN_DO_BOT"

func action(body string) {
  req, _ := http.NewRequest("POST", base+"/api/action", bytes.NewBufferString(body))
  req.Header.Set("Authorization", "Bearer "+token)
  req.Header.Set("Content-Type", "application/json")
  res, err := http.DefaultClient.Do(req)
  if err != nil { panic(err) }
  defer res.Body.Close()
  b, _ := io.ReadAll(res.Body)
  fmt.Println(string(b))
}

func main() {
  body := ` + "`" + `{"name":"sendMessage","args":["ID_DO_CANAL","OlÃ¡! Sou um bot ðŸ¤–",{"embeds":[{"title":"Bem-vindo!","description":"Enviado pela API do Clutch","color":"#58d6ff"}],"components":[{"type":"action_row","components":[{"type":"button","style":"primary","label":"Confirmar","customId":"confirmar"}]}]}]}` + "`" + `
  action(body)
}`,
  php: `<?php
$base = "https://SEU-DOMINIO";
$token = "TOKEN_DO_BOT";

function action($name, $args) {
  global $base, $token;
  $ch = curl_init("$base/api/action");
  curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ["Authorization: Bearer $token", "Content-Type: application/json"],
    CURLOPT_POSTFIELDS => json_encode(["name" => $name, "args" => $args]),
  ]);
  $res = curl_exec($ch);
  curl_close($ch);
  return json_decode($res, true);
}

$result = action("sendMessage", ["ID_DO_CANAL", "OlÃ¡! Sou um bot ðŸ¤–", [
  "embeds" => [[
    "title" => "Bem-vindo!",
    "description" => "Enviado pela **API de bots** do Clutch.",
    "color" => "#58d6ff",
    "footer" => ["text" => "Clutch Bot API"]
  ]],
  "components" => [[
    "type" => "action_row",
    "components" => [
      ["type" => "button", "style" => "primary", "label" => "Confirmar", "customId" => "confirmar"],
      ["type" => "button", "style" => "link", "label" => "Abrir site", "url" => "https://SEU-DOMINIO"]
    ]
  ]]
]]);
print_r($result);`,
  ruby: `require "net/http"
require "json"
require "uri"

BASE = "https://SEU-DOMINIO"
TOKEN = "TOKEN_DO_BOT"

def action(name, args)
  uri = URI("#{BASE}/api/action")
  req = Net::HTTP::Post.new(uri, "Content-Type" => "application/json", "Authorization" => "Bearer #{TOKEN}")
  req.body = JSON.dump({ name: name, args: args })
  res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") { |h| h.request(req) }
  JSON.parse(res.body)
end

puts action("sendMessage", ["ID_DO_CANAL", "OlÃ¡! Sou um bot ðŸ¤–", {
  "embeds" => [{
    "title" => "Bem-vindo!",
    "description" => "Enviado pela **API de bots** do Clutch.",
    "color" => "#58d6ff",
    "footer" => { "text" => "Clutch Bot API" }
  }],
  "components" => [{
    "type" => "action_row",
    "components" => [
      { "type" => "button", "style" => "primary", "label" => "Confirmar", "customId" => "confirmar" },
      { "type" => "button", "style" => "link", "label" => "Abrir site", "url" => "https://SEU-DOMINIO" }
    ]
  }]
}])`,
  curl: `# 1) Descobrir IDs (canais/servidores)
curl -s https://SEU-DOMINIO/api/state \\
  -H "Authorization: Bearer TOKEN_DO_BOT"

# 2) Enviar mensagem com embed + botÃµes (Componentes V2)
curl -X POST https://SEU-DOMINIO/api/action \\
  -H "Authorization: Bearer TOKEN_DO_BOT" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "sendMessage",
    "args": [
      "ID_DO_CANAL",
      "OlÃ¡! Sou um bot ðŸ¤–",
      {
        "embeds": [{
          "title": "Bem-vindo!",
          "description": "Mensagem enviada pela **API de bots** do Clutch.",
          "color": "#58d6ff",
          "footer": { "text": "Clutch Bot API" }
        }],
        "components": [{
          "type": "action_row",
          "components": [
            { "type": "button", "style": "primary", "label": "Confirmar", "customId": "confirmar" },
            { "type": "button", "style": "link", "label": "Abrir site", "url": "https://SEU-DOMINIO" }
          ]
        }]
      }
    ]
  }'`,
};

const AI_PROMPT = (langLabel: string, code: string) => `VocÃª Ã© um desenvolvedor especialista em bots. Crie um bot bÃ¡sico para a plataforma Clutch (estilo Discord) usando ${langLabel}.

## Objetivo
- Conectar na API do Clutch com token de bot
- Registrar comandos slash do bot
- Ler o estado para descobrir IDs de canais
- Enviar uma mensagem com embed e botÃµes (componentes v2)
- Responder ao comando /ping com um embed

## API Clutch (base)
- Base URL: https://SEU-DOMINIO
- Auth: Authorization: Bearer TOKEN_DO_BOT
- GET /api/state -> retorna { users, servers, channels, dms, messages, botCommands, ... }
- POST /api/action -> body { "name": "<action>", "args": [ ... ] }

## Actions permitidas para bot
- sendMessage(channelId, content, opts?)
  opts: { replyTo?, embeds?, components? }
- editMessage(messageId, content)
- deleteMessage(messageId)
- toggleReaction(messageId, emoji)
- registerCommands(botId, commands[])
  commands: [{ name: "ping", description: "Responde com pong", usage: "/ping" }]

## Formato embed/componentes v2
embeds: [{ title, description, color, footer:{text}, fields:[{name,value,inline}], image, thumbnail, timestamp }]
components: [{ type:"action_row", components:[
  { type:"button", style:"primary"|"secondary"|"success"|"danger"|"link", label:"...", customId:"...", url:"..." }
]}]

## Regras
- NÃ£o exponha o token no front-end.
- Use apenas actions permitidas para bot.
- Inclua tratamento de erro (401/403/429).
- CÃ³digo completo, pronto para rodar.

## Exemplo base (${langLabel})
${code}

Agora gere o projeto/cÃ³digo completo do bot com:
1) comando /ping (responde embed "Pong")
2) comando /ticket (envia embed com botÃ£o)
3) registro dos comandos via registerCommands
4) instruÃ§Ãµes de como rodar`;

const ENDPOINTS: { method: string; path: string; auth: string; desc: string }[] = [
  { method: "POST", path: "/api/bots", auth: "UsuÃ¡rio", desc: "Cria um bot. Body: { name }. Retorna { bot, token } (token sÃ³ aparece aqui)." },
  { method: "GET", path: "/api/bots", auth: "UsuÃ¡rio", desc: "Lista seus bots e os servidores de cada um." },
  { method: "POST", path: "/api/bots/:id/token", auth: "UsuÃ¡rio", desc: "Revoga tokens antigos e gera um novo. Retorna { token }." },
  { method: "POST", path: "/api/bots/:id/servers", auth: "UsuÃ¡rio", desc: "Adiciona o bot a um servidor. Body: { serverId }." },
  { method: "DELETE", path: "/api/bots/:id/servers/:sid", auth: "UsuÃ¡rio", desc: "Remove o bot do servidor." },
  { method: "DELETE", path: "/api/bots/:id", auth: "UsuÃ¡rio", desc: "Exclui o bot permanentemente." },
  { method: "GET", path: "/api/state", auth: "UsuÃ¡rio/Bot", desc: "Estado completo (usuÃ¡rios, servidores, canais, mensagens...). Use para descobrir IDs." },
  { method: "POST", path: "/api/action", auth: "UsuÃ¡rio/Bot", desc: "Executa uma aÃ§Ã£o. Body: { name, args }. Bot sÃ³ pode usar aÃ§Ãµes permitidas." },
];

const BOT_ACTIONS: { name: string; args: string; desc: string }[] = [
  { name: "sendMessage", args: '(channelId, content, opts?)', desc: "Envia mensagem. opts: { replyTo?, attachments?, embeds?, components? }" },
  { name: "editMessage", args: "(messageId, content)", desc: "Edita mensagem enviada pelo prÃ³prio bot." },
  { name: "deleteMessage", args: "(messageId)", desc: "Apaga mensagem enviada pelo prÃ³prio bot." },
  { name: "toggleReaction", args: "(messageId, emoji)", desc: "Adiciona/remove reaÃ§Ã£o em uma mensagem." },
];

const PERMS = [
  { name: "VIEW_CHANNELS", desc: "Ver canais do servidor (membro)." },
  { name: "SEND_MESSAGES", desc: "Enviar mensagens em canais de texto." },
  { name: "EMBED_LINKS", desc: "Enviar embeds/links ricos (via sendMessage.embeds)." },
  { name: "ATTACH_FILES", desc: "Enviar anexos (attachments)." },
  { name: "ADD_REACTIONS", desc: "Reagir mensagens (toggleReaction)." },
  { name: "READ_MESSAGE_HISTORY", desc: "Ler histÃ³rico via GET /api/state." },
  { name: "USE_EXTERNAL_EMOJIS", desc: "Usar emojis nas mensagens/componentes." },
  { name: "MANAGE_MESSAGES", desc: "(usuÃ¡rio/mod) apagar/pinar; bot sÃ³ apaga as prÃ³prias." },
  { name: "MENTION_EVERYONE", desc: "Mencionar @everyone (controlado por permissÃ£o do servidor)." },
  { name: "KICK_MEMBERS / BAN_MEMBERS / MODERATE_MEMBERS", desc: "ModeraÃ§Ã£o (apenas contas com permissÃ£o no servidor; bots nÃ£o executam essas actions)." },
];

export default function DevPortalModal({ onClose }: { onClose: () => void }) {
  const sessionId = useStore((s) => s.sessionId);
  const me = useStore((s) => s.users.find((u) => u.id === s.sessionId));
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const servers = useStore((s) => s.servers);
  const devMode = settings.devMode === true;

  const [tab, setTab] = useState<"bots" | "docs" | "conta">("bots");
  const [bots, setBots] = useState<any[] | null>(null);
  const [botName, setBotName] = useState("");
  const [freshToken, setFreshToken] = useState<{ bot: string; token: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [addTo, setAddTo] = useState<Record<string, string>>({});
  const [lang, setLang] = useState<Lang>("js");

  const myServers = servers.filter((s) => sessionId && s.memberIds.includes(sessionId));

  const loadBots = () => { api.listBots().then((d) => setBots(d.bots)).catch(() => setBots([])); };
  useEffect(() => { if (devMode && tab === "bots") loadBots(); }, [devMode, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setMsg(null);
    try { await fn(); } catch (e: any) { setMsg(e?.message ?? "erro"); }
    setBusy(false);
  };
  const createBot = () => run(async () => {
    if (!botName.trim()) return;
    const r = await api.createBot(botName.trim());
    setFreshToken({ bot: r.bot.displayName, token: r.token });
    setBotName(""); loadBots();
  });
  const regen = (id: string) => run(async () => {
    const r = await api.regenBotToken(id);
    const b = bots?.find((x) => x.id === id);
    setFreshToken({ bot: b?.displayName ?? id, token: r.token });
    setMsg("token antigo revogado â€” copie o novo agora");
  });
  const del = (id: string) => run(async () => {
    if (!window.confirm("Excluir esse bot permanentemente?")) return;
    await api.deleteBot(id); setFreshToken(null); loadBots(); await refreshFromServer();
  });
  const addBot = (botId: string) => run(async () => {
    const sid = addTo[botId];
    if (!sid) { setMsg("escolha um servidor"); return; }
    await api.addBotToServer(botId, sid); await refreshFromServer(); loadBots(); setMsg("bot adicionado ao servidor âœ“");
  });
  const removeBot = (botId: string, serverId: string) => run(async () => {
    await api.removeBotFromServer(botId, serverId); await refreshFromServer(); loadBots();
  });

  if (!me) return null;

  return (
    <Modal title="Portal do desenvolvedor" onClose={onClose} xl>
      <div className="mb-4 flex items-center justify-between rounded-xl border border-edge bg-abyss/50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Terminal size={16} className={devMode ? "text-neon-lime" : "text-ink-dim"} />
          <div>
            <p className="font-display text-[11px] font-bold tracking-widest uppercase text-ink">Modo desenvolvedor</p>
            <p className="font-body text-[11px] text-ink-dim">{devMode ? "desbloqueado â€” crie bots e use a API" : "ative para acessar bots e documentaÃ§Ã£o da API"}</p>
          </div>
        </div>
        <button onClick={() => updateSettings({ devMode: !devMode })} className={`relative h-6 w-11 rounded-full transition-colors ${devMode ? "bg-neon-lime/80" : "bg-edge"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${devMode ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>

      {!devMode ? (
        <div className="rounded-xl border border-dashed border-edge p-8 text-center">
          <Code2 size={28} className="mx-auto mb-3 text-ink-dim/50" />
          <p className="font-body text-sm text-ink-dim">Ative o <span className="text-neon-lime">modo desenvolvedor</span> para criar bots, gerar tokens e consultar a documentaÃ§Ã£o tÃ©cnica da API do Clutch.</p>
        </div>
      ) : (
        <>
          <nav className="mb-4 flex gap-1.5">
            {([["bots", "Bots", Bot], ["docs", "DocumentaÃ§Ã£o", Code2], ["conta", "Minha conta", KeyRound]] as const).map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${tab === id ? "btn-neon" : "text-ink-dim hover:bg-edge/40 hover:text-ink"}`}>
                <Icon size={12} />{label}
              </button>
            ))}
          </nav>

          {tab === "bots" && (
            <div className="space-y-4">
              <a href="/dev/docs" target="_blank" rel="noreferrer" className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-display text-[11px] font-bold tracking-widest uppercase">
                <BookOpen size={14} /> Abrir documentação completa da API
              </a>
              <div className="rounded-xl border border-edge bg-abyss/40 p-3">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Criar bot</p>
                <div className="flex gap-2">
                  <input className={`${inputCls} flex-1`} placeholder="nome do bot (ex: Moderador)" value={botName} maxLength={24} onChange={(e) => setBotName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createBot()} />
                  <button onClick={createBot} disabled={busy || !botName.trim()} className="btn-neon shrink-0 rounded-xl px-3 font-display text-[10px] font-bold tracking-widest uppercase disabled:opacity-40"><Plus size={12} className="mr-1 inline" />Criar</button>
                </div>
              </div>

              {freshToken && (
                <div className="rounded-lg border border-neon-lime/40 bg-neon-lime/10 p-3">
                  <p className="font-body text-[10px] font-bold tracking-widest text-neon-lime uppercase">token de {freshToken.bot} â€” copie agora, nÃ£o serÃ¡ mostrado de novo</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{freshToken.token}</code>
                    <CopyBtn text={freshToken.token} />
                  </div>
                </div>
              )}
              {msg && <p className="font-body text-xs text-neon-cyan">{msg}</p>}

              <div className="space-y-1.5">
                {bots === null && <p className="py-3 text-center font-body text-xs text-ink-dim/60">carregandoâ€¦</p>}
                {bots?.length === 0 && <p className="py-3 text-center font-body text-xs text-ink-dim/60">vocÃª ainda nÃ£o tem bots</p>}
                {bots?.map((b) => (
                  <div key={b.id} className="rounded-xl border border-edge bg-abyss/40 px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <Bot size={16} className="shrink-0 text-neon-purple" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-body text-sm font-semibold text-ink">{b.displayName}</p>
                        <p className="truncate font-body text-[10px] text-ink-dim">{b.username} â€¢ {b.servers?.length ? b.servers.map((s: any) => s.name).join(", ") : "em nenhum servidor"}</p>
                      </div>
                      <button onClick={() => regen(b.id)} disabled={busy} title="Regenerar token" className="rounded-lg p-1.5 text-ink-dim hover:text-neon-cyan"><RefreshCw size={13} /></button>
                      <button onClick={() => del(b.id)} disabled={busy} title="Excluir bot" className="rounded-lg p-1.5 text-ink-dim hover:text-neon-red"><Trash2 size={13} /></button>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <select value={addTo[b.id] ?? ""} onChange={(e) => setAddTo((m) => ({ ...m, [b.id]: e.target.value }))} className="neon-input min-w-0 flex-1 rounded-lg px-2 py-1.5 font-body text-xs text-ink">
                        <option value="">adicionar a servidorâ€¦</option>
                        {myServers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <button onClick={() => addBot(b.id)} disabled={busy || !addTo[b.id]} className="btn-ghost shrink-0 rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase disabled:opacity-40">add</button>
                    </div>
                    {(b.servers ?? []).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {b.servers.map((s: any) => (
                          <button key={s.id} onClick={() => removeBot(b.id, s.id)} disabled={busy} className="rounded-full border border-neon-red/30 px-2 py-0.5 font-body text-[10px] text-neon-red/80 hover:bg-neon-red/10" title="remover do servidor">{s.name} âœ•</button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "docs" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-neon-cyan/25 bg-neon-cyan/5 p-4">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Tutorial rÃ¡pido â€” crie seu bot em 4 passos</p>
                <ol className="space-y-1.5 font-body text-xs leading-relaxed text-ink-dim">
                  <li><span className="font-bold text-ink">1.</span> Na aba <span className="text-ink">Bots</span>, crie um bot e <span className="text-neon-lime">copie o token</span> (ele sÃ³ aparece uma vez).</li>
                  <li><span className="font-bold text-ink">2.</span> Adicione o bot a um servidor seu (seletor â€œadicionar a servidorâ€).</li>
                  <li><span className="font-bold text-ink">3.</span> Pegue o <span className="text-ink">ID do canal</span> onde quer postar: chame <code className="font-mono text-neon-cyan">GET /api/state</code> com o token do bot e leia <code className="font-mono text-neon-cyan">channels[].id</code>.</li>
                  <li><span className="font-bold text-ink">4.</span> FaÃ§a um <code className="font-mono text-neon-cyan">POST /api/action</code> com <code className="font-mono text-neon-cyan">sendMessage</code>. Pronto â€” seu bot falou no chat.</li>
                </ol>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href="/dev/docs" target="_blank" rel="noreferrer" className="btn-neon flex items-center gap-1.5 rounded-lg px-3 py-2 font-display text-[10px] font-bold tracking-widest uppercase">
                    <BookOpen size={12} />Docs completa (nova pÃ¡gina)
                  </a>
                  <span className="self-center font-body text-[11px] text-ink-dim">API completa â€¢ embeds â€¢ botÃµes/componentes v2 â€¢ permissÃµes</span>
                </div>
              </div>

              <div className="rounded-xl border border-edge bg-abyss/40 p-4">
                <p className="mb-3 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Linguagem do bot (uma aba por linguagem)</p>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {LANGS.map((l) => (
                    <button key={l.id} onClick={() => setLang(l.id)} className={`rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${lang === l.id ? "btn-neon" : "border border-edge text-ink-dim hover:text-ink"}`}>
                      {l.label}
                    </button>
                  ))}
                </div>
                <div className="mb-3 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-edge/70 bg-black/30 px-3 py-2">
                    <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Arquivo sugerido</p>
                    <p className="font-mono text-xs text-neon-cyan">{lang === "js" ? "bot.mjs" : lang === "python" ? "bot.py" : lang === "java" ? "Bot.java" : lang === "csharp" ? "Bot.cs" : lang === "go" ? "main.go" : lang === "php" ? "bot.php" : lang === "ruby" ? "bot.rb" : "commands.sh"}</p>
                  </div>
                  <div className="rounded-lg border border-edge/70 bg-black/30 px-3 py-2">
                    <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Onde achar docs</p>
                    <p className="font-body text-[11px] text-ink-dim">{lang === "js" ? "nodejs.org/docs â€¢ MDN Fetch" : lang === "python" ? "docs.python.org â€¢ requests" : lang === "java" ? "docs.oracle.com/java â€¢ HttpClient" : lang === "csharp" ? "learn.microsoft.com/dotnet" : lang === "go" ? "go.dev/doc â€¢ net/http" : lang === "php" ? "php.net â€¢ curl" : lang === "ruby" ? "ruby-doc.org â€¢ net/http" : "curl.se/docs"}</p>
                  </div>
                  <div className="rounded-lg border border-edge/70 bg-black/30 px-3 py-2">
                    <p className="font-body text-[10px] font-bold tracking-widest text-ink-dim uppercase">Docs do Clutch</p>
                    <a href="/dev/docs" target="_blank" rel="noreferrer" className="font-body text-[11px] text-neon-cyan hover:underline">Abrir documentaÃ§Ã£o completa da API de bots â†’</a>
                  </div>
                </div>
                <pre className="max-h-72 overflow-auto rounded-lg bg-black/60 p-3 font-mono text-[11px] leading-relaxed text-neon-lime/90">{QUICKSTART[lang]}</pre>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="font-body text-[11px] text-ink-dim">Troque <code className="font-mono text-neon-cyan">SEU-DOMINIO</code>, <code className="font-mono text-neon-cyan">TOKEN_DO_BOT</code> e <code className="font-mono text-neon-cyan">ID_DO_CANAL</code>.</p>
                  <CopyBtn text={QUICKSTART[lang]} label="copiar cÃ³digo" />
                </div>
              </div>

              <div className="rounded-xl border border-neon-lime/25 bg-neon-lime/5 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-[10px] font-bold tracking-widest text-neon-lime uppercase">Prompt pronto para IA (criar bot + slash commands + embeds)</p>
                  <CopyBtn text={AI_PROMPT(LANGS.find((l) => l.id === lang)?.label ?? lang, QUICKSTART[lang])} label="copiar prompt" />
                </div>
                <p className="mb-2 font-body text-[11px] text-ink-dim">Copie e cole esse prompt no ChatGPT/Claude/Cursor para gerar um bot bÃ¡sico na linguagem selecionada, jÃ¡ com comandos slash e embeds.</p>
                <pre className="max-h-56 overflow-auto rounded-lg bg-black/60 p-3 font-mono text-[10px] leading-relaxed text-ink-dim">{AI_PROMPT(LANGS.find((l) => l.id === lang)?.label ?? lang, QUICKSTART[lang])}</pre>
              </div>


            </div>
          )}

          {tab === "conta" && (
            <div className="space-y-3">
              {([["E-mail", me.email || "-"], ["Usuario", me.username], ["ID publico", publicId(me)], ["ID interno", me.id]] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/40 px-3 py-2.5">
                  <span className="w-24 shrink-0 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">{k}</span>
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">{v}</code>
                  <CopyBtn text={v} />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
