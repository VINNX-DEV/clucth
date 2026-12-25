"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Copy, ExternalLink } from "lucide-react";

type Lang = "nodejs" | "python" | "java";
const LANGS: { id: Lang; label: string; file: string; install: string; run: string; docs: { label: string; url: string }[]; code: string }[] = [
  {
    id: "nodejs", label: "Node.js", file: "bot.mjs", install: "Node.js 18+ (fetch nativo)", run: "node bot.mjs",
    docs: [{ label: "Node.js Docs", url: "https://nodejs.org/docs/latest/api/" }, { label: "Fetch API (MDN)", url: "https://developer.mozilla.org/docs/Web/API/Fetch_API" }],
    code: `const BASE = "https://SEU-DOMINIO";
const TOKEN = process.env.BOT_TOKEN;
const BOT_ID = process.env.BOT_ID;

async function action(name, args = []) {
  const r = await fetch(\`\${BASE}/api/action\`, {
    method: "POST",
    headers: { Authorization: \`Bearer \${TOKEN}\`, "Content-Type": "application/json" },
    body: JSON.stringify({ name, args })
  });
  const data = await r.json();
  if (!r.ok || data.ok === false) throw new Error(data.error || r.status);
  return data.result;
}

const state = await (await fetch(\`\${BASE}/api/state\`, { headers: { Authorization: \`Bearer \${TOKEN}\` } })).json();
const channelId = state.channels[0].id;

await action("registerCommands", [BOT_ID, [
  { name: "ping", description: "Responde com pong", usage: "/ping" },
  { name: "ticket", description: "Abre um ticket", usage: "/ticket [motivo]" }
]]);

await action("sendMessage", [channelId, "Bot online ✅", {
  embeds: [{ title: "Painel", description: "Use **/ticket** para abrir suporte.", color: "#58d6ff", footer: { text: "Clutch Bot" } }],
  components: [{ type: "action_row", components: [
    { type: "button", style: "primary", label: "Abrir ticket", customId: "ticket_open" },
    { type: "button", style: "link", label: "Site", url: "https://SEU-DOMINIO" }
  ]}]
}]);`,
  },
  {
    id: "python", label: "Python", file: "bot.py", install: "Python 3.10+  |  pip install requests", run: "python bot.py",
    docs: [{ label: "Python Docs", url: "https://docs.python.org/3/" }, { label: "Requests", url: "https://requests.readthedocs.io/en/latest/" }],
    code: `import os, requests
BASE = "https://SEU-DOMINIO"
TOKEN = os.environ["BOT_TOKEN"]
BOT_ID = os.environ["BOT_ID"]
H = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}

def action(name, args=None):
    r = requests.post(f"{BASE}/api/action", headers=H, json={"name": name, "args": args or []}, timeout=20)
    d = r.json()
    if not r.ok or d.get("ok") is False: raise Exception(d.get("error", r.status_code))
    return d.get("result")

state = requests.get(f"{BASE}/api/state", headers=H, timeout=20).json()
channel_id = state["channels"][0]["id"]

action("registerCommands", [BOT_ID, [
    {"name": "ping", "description": "Responde com pong", "usage": "/ping"},
    {"name": "ticket", "description": "Abre um ticket", "usage": "/ticket [motivo]"}
]])

action("sendMessage", [channel_id, "Bot online ✅", {
    "embeds": [{"title": "Painel", "description": "Use **/ticket** para abrir suporte.", "color": "#58d6ff"}],
    "components": [{"type": "action_row", "components": [
        {"type": "button", "style": "primary", "label": "Abrir ticket", "customId": "ticket_open"},
        {"type": "button", "style": "link", "label": "Site", "url": "https://SEU-DOMINIO"}
    ]}]
}])`,
  },
  {
    id: "java", label: "Java", file: "Bot.java", install: "Java 11+ (HttpClient nativo) | opcional: Gson/Jackson", run: "javac Bot.java && java Bot",
    docs: [{ label: "Java Docs", url: "https://docs.oracle.com/en/java/" }, { label: "HttpClient", url: "https://docs.oracle.com/en/java/javase/17/docs/api/java.net.http/java/net/http/HttpClient.html" }],
    code: `// Java 11+ (exemplo mínimo)
static final String BASE = "https://SEU-DOMINIO";
static final String TOKEN = System.getenv("BOT_TOKEN");
static final String BOT_ID = System.getenv("BOT_ID");

static String post(String path, String json) throws Exception {
  var req = HttpRequest.newBuilder(URI.create(BASE + path))
    .header("Authorization", "Bearer " + TOKEN)
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(json)).build();
  return HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString()).body();
}
// registre comandos e envie mensagem via POST /api/action com name/args (JSON)`,
  },
];

const ENDPOINTS = [
  ["POST", "/api/bots", "Usuário", "Cria bot {name} -> {bot, token}"],
  ["GET", "/api/bots", "Usuário", "Lista bots do usuário"],
  ["POST", "/api/bots/:id/token", "Usuário", "Regenera token do bot"],
  ["POST", "/api/bots/:id/servers", "Usuário", "Adiciona bot ao servidor {serverId}"],
  ["DELETE", "/api/bots/:id/servers/:sid", "Usuário", "Remove bot do servidor"],
  ["DELETE", "/api/bots/:id", "Usuário", "Exclui bot"],
  ["GET", "/api/state", "User/Bot", "Estado completo (servidores, canais, mensagens, botCommands)"],
  ["POST", "/api/action", "User/Bot", "Executa ação {name,args}"],
];

const ACTIONS = [
  ["sendMessage", "(channelId, content, opts?)", "Envia mensagem (texto, embeds, components, replyTo)"],
  ["editMessage", "(messageId, content)", "Edita mensagem do próprio bot"],
  ["deleteMessage", "(messageId)", "Apaga mensagem do próprio bot"],
  ["toggleReaction", "(messageId, emoji)", "Reage/remove reação"],
  ["registerCommands", "(botId, commands[])", "Registra slash commands do bot"],
  ["clearBotCommands", "(botId)", "Limpa comandos do bot"],
];

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return <button onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setOk(true); setTimeout(() => setOk(false), 1200); }} className="rounded-lg border border-edge px-2.5 py-1 font-mono text-[10px] text-ink-dim hover:text-neon-cyan">{ok ? "copiado" : <><Copy size={11} className="mr-1 inline"/>copiar</>}</button>;
}

export default function BotDocsPage() {
  const [lang, setLang] = useState<Lang>("nodejs");
  const L = LANGS.find((x) => x.id === lang)!;
  return (
    <main className="min-h-screen bg-[#0b0b0d] text-ink">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <Link href="/chat" className="mb-3 inline-flex items-center gap-2 font-body text-xs text-ink-dim hover:text-neon-cyan"><ArrowLeft size={14}/>Voltar ao Clutch</Link>
            <h1 className="font-display text-2xl font-black tracking-[0.2em] uppercase"><BookOpen size={22} className="mr-2 inline text-neon-cyan"/>Docs da API de Bots</h1>
            <p className="mt-2 max-w-2xl font-body text-sm text-ink-dim">Documentação completa para criar bots no Clutch: autenticação, endpoints, slash commands, embeds e componentes v2.</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="space-y-3 rounded-2xl border border-edge bg-panel/60 p-4">
            <p className="font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Linguagem</p>
            <div className="space-y-1.5">
              {LANGS.map((l) => (
                <button key={l.id} onClick={() => setLang(l.id)} className={`w-full rounded-lg px-3 py-2 text-left font-display text-[11px] font-bold tracking-wide transition-all ${lang === l.id ? "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/40" : "border border-edge text-ink-dim hover:text-ink"}`}>{l.label}</button>
              ))}
            </div>
            <div className="rounded-xl border border-edge bg-abyss/40 p-3">
              <p className="font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Fontes</p>
              <div className="mt-2 space-y-1.5">
                {L.docs.map((d) => <a key={d.url} href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-body text-xs text-neon-cyan hover:underline"><ExternalLink size={12}/>{d.label}</a>)}
              </div>
            </div>
          </aside>

          <div className="space-y-4">
            <section className="rounded-2xl border border-edge bg-panel/60 p-4">
              <p className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Início rápido — {L.label}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-edge bg-abyss/40 p-3"><p className="font-body text-[10px] uppercase tracking-widest text-ink-dim">Arquivo</p><p className="font-mono text-sm text-ink">{L.file}</p></div>
                <div className="rounded-lg border border-edge bg-abyss/40 p-3"><p className="font-body text-[10px] uppercase tracking-widest text-ink-dim">Instalar</p><p className="font-body text-sm text-ink">{L.install}</p></div>
                <div className="rounded-lg border border-edge bg-abyss/40 p-3"><p className="font-body text-[10px] uppercase tracking-widest text-ink-dim">Rodar</p><p className="font-mono text-sm text-ink">{L.run}</p></div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="font-body text-xs text-ink-dim">Exemplo base (conecta, registra slash commands, envia embed + botão).</p>
                <CopyBtn text={L.code} />
              </div>
              <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl bg-black/60 p-4 font-mono text-[11px] leading-relaxed text-neon-lime/90">{L.code}</pre>
            </section>

            <section className="rounded-2xl border border-edge bg-panel/60 p-4">
              <p className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Autenticação</p>
              <p className="mt-2 font-body text-sm text-ink-dim">Use <code className="font-mono text-neon-cyan">Authorization: Bearer &lt;TOKEN&gt;</code>. Token de usuário gerencia bots; token de bot executa ações. Base URL: <code className="font-mono text-neon-cyan">https://SEU-DOMINIO</code>.</p>
            </section>

            <section className="rounded-2xl border border-edge bg-panel/60 p-4">
              <p className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Endpoints</p>
              <div className="mt-2 space-y-1.5">
                {ENDPOINTS.map((e) => (
                  <div key={e[1]+e[0]} className="grid grid-cols-[60px_minmax(0,1fr)] gap-x-3 gap-y-0.5 rounded-lg border border-edge/70 bg-abyss/30 px-3 py-2 font-mono text-[11px] sm:grid-cols-[60px_220px_70px_minmax(0,1fr)]">
                    <span className={e[0]==="DELETE"?"text-neon-red":e[0]==="POST"?"text-neon-lime":"text-neon-cyan"}>{e[0]}</span>
                    <span className="text-ink break-all">{e[1]}</span>
                    <span className="hidden text-neon-amber sm:block">{e[2]}</span>
                    <span className="col-span-2 font-body text-[11px] text-ink-dim sm:col-span-1">{e[3]}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-edge bg-panel/60 p-4">
              <p className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Actions do bot (POST /api/action)</p>
              <div className="mt-2 space-y-1.5">
                {ACTIONS.map((a) => (
                  <div key={a[0]} className="rounded-lg border border-edge/70 bg-abyss/30 px-3 py-2 font-mono text-[11px]">
                    <span className="text-neon-cyan">{a[0]}</span> <span className="text-ink-dim">{a[1]}</span>
                    <p className="mt-1 font-body text-[11px] text-ink-dim">{a[2]}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-edge bg-panel/60 p-4">
              <p className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Slash commands, embeds e botões (Componentes V2)</p>
              <pre className="mt-2 overflow-auto rounded-xl bg-black/60 p-4 font-mono text-[11px] leading-relaxed text-ink-dim">{`// 1) Registrar comandos do bot (aparece no preview ao digitar / no chat)
await action("registerCommands", [BOT_ID, [
  { name: "ping", description: "Responde com pong", usage: "/ping" },
  { name: "ticket", description: "Abre um ticket", usage: "/ticket [motivo]" }
]]);

// 2) Enviar embed + botões
await action("sendMessage", [channelId, "Olá!", {
  embeds: [{
    title: "Título",
    description: "Descrição com **markdown**",
    color: "#58d6ff",
    fields: [{ name: "Campo", value: "Valor", inline: true }],
    footer: { text: "Clutch Bot" },
    timestamp: Date.now()
  }],
  components: [{ type: "action_row", components: [
    { type:"button", style:"primary", label:"Confirmar", customId:"confirmar" },
    { type:"button", style:"danger", label:"Cancelar", customId:"cancelar" },
    { type:"button", style:"link", label:"Abrir site", url:"https://..." }
  ]}]
}]);`}</pre>
              <p className="mt-2 font-body text-xs text-ink-dim">Estilos de botão: primary, secondary, success, danger, link. Limites: 10 embeds, 5 action rows, 5 botões por row.</p>
            </section>

            <section className="rounded-2xl border border-edge bg-panel/60 p-4">
              <p className="font-display text-[10px] font-bold tracking-widest text-neon-cyan uppercase">Erros e permissões</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 font-body text-sm text-ink-dim">
                <li><span className="text-neon-red">401</span> token inválido/ausente. <span className="text-neon-red">403</span> ação não permitida para bot. <span className="text-neon-red">429</span> rate limit.</li>
                <li>Bot só executa: sendMessage, editMessage, deleteMessage, toggleReaction, registerCommands, clearBotCommands.</li>
                <li>O bot precisa estar no servidor/canal alvo para enviar mensagem.</li>
                <li>Guarde o token em variável de ambiente (<code className="font-mono text-neon-cyan">BOT_TOKEN</code>), nunca no front-end.</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
