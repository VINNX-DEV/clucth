"use client";

import { useEffect, useState } from "react";
import { useStore, publicId } from "@/lib/store";
import { api } from "@/lib/api";
import { refreshFromServer } from "@/lib/sync";
import { Bot, Code2, Copy, KeyRound, Plus, RefreshCw, Terminal, Trash2, X } from "lucide-react";
import { Modal } from "./Modals";

const inputCls = "neon-input w-full rounded-lg px-4 py-2.5 font-body text-base text-ink";

function CopyBtn({ text, label = "copiar" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
      className="btn-ghost shrink-0 rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase"
    >
      {ok ? "copiado!" : <><Copy size={10} className="mr-1 inline" />{label}</>}
    </button>
  );
}

const ENDPOINTS: { method: string; path: string; desc: string }[] = [
  { method: "POST", path: "/api/bots", desc: "Cria um bot — retorna { bot, token } (token só aparece aqui)" },
  { method: "GET", path: "/api/bots", desc: "Lista seus bots e os servidores de cada um" },
  { method: "POST", path: "/api/bots/:id/token", desc: "Revoga tokens antigos e gera um novo" },
  { method: "POST", path: "/api/bots/:id/servers", desc: "Adiciona o bot a um servidor { serverId }" },
  { method: "DELETE", path: "/api/bots/:id/servers/:sid", desc: "Remove o bot do servidor" },
  { method: "DELETE", path: "/api/bots/:id", desc: "Exclui o bot permanentemente" },
];

const BOT_ACTIONS: { name: string; args: string; desc: string }[] = [
  { name: "sendMessage", args: "[channelId, content, opts?]", desc: "Envia mensagem no canal" },
  { name: "toggleReaction", args: "[messageId, emoji]", desc: "Reage/remove reação" },
  { name: "editMessage", args: "[messageId, content]", desc: "Edita mensagem própria" },
  { name: "deleteMessage", args: "[messageId]", desc: "Apaga mensagem própria" },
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
  const [addTo, setAddTo] = useState<Record<string, string>>({}); // botId -> serverId

  const myServers = servers.filter((s) => sessionId && s.memberIds.includes(sessionId));

  const loadBots = () => {
    api.listBots().then((d) => setBots(d.bots)).catch(() => setBots([]));
  };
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
    setBotName("");
    loadBots();
  });

  const regen = (id: string) => run(async () => {
    const r = await api.regenBotToken(id);
    const b = bots?.find((x) => x.id === id);
    setFreshToken({ bot: b?.displayName ?? id, token: r.token });
    setMsg("token antigo revogado — copie o novo agora");
  });

  const del = (id: string) => run(async () => {
    if (!window.confirm("Excluir esse bot permanentemente?")) return;
    await api.deleteBot(id);
    setFreshToken(null);
    loadBots();
    await refreshFromServer();
  });

  const addBot = (botId: string) => run(async () => {
    const sid = addTo[botId];
    if (!sid) { setMsg("escolha um servidor"); return; }
    await api.addBotToServer(botId, sid);
    await refreshFromServer();
    loadBots();
    setMsg("bot adicionado ao servidor ✓");
  });

  const removeBot = (botId: string, serverId: string) => run(async () => {
    await api.removeBotFromServer(botId, serverId);
    await refreshFromServer();
    loadBots();
  });

  if (!me) return null;

  return (
    <Modal title="Portal do desenvolvedor" onClose={onClose} xl>
      {/* toggle modo dev */}
      <div className="mb-4 flex items-center justify-between rounded-xl border border-edge bg-abyss/50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Terminal size={16} className={devMode ? "text-neon-lime" : "text-ink-dim"} />
          <div>
            <p className="font-display text-[11px] font-bold tracking-widest uppercase text-ink">Modo desenvolvedor</p>
            <p className="font-body text-[11px] text-ink-dim">
              {devMode ? "desbloqueado — crie bots e use a API" : "ative para acessar bots e documentação da API"}
            </p>
          </div>
        </div>
        <button
          onClick={() => updateSettings({ devMode: !devMode })}
          className={`relative h-6 w-11 rounded-full transition-colors ${devMode ? "bg-neon-lime/80" : "bg-edge"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${devMode ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>

      {!devMode ? (
        <div className="rounded-xl border border-dashed border-edge p-8 text-center">
          <Code2 size={28} className="mx-auto mb-3 text-ink-dim/50" />
          <p className="font-body text-sm text-ink-dim">
            Ative o <span className="text-neon-lime">modo desenvolvedor</span> para criar bots,
            gerar tokens e consultar a documentação técnica da API do Clutch.
          </p>
        </div>
      ) : (
        <>
          <nav className="mb-4 flex gap-1.5">
            {([["bots", "Bots", Bot], ["docs", "Documentação", Code2], ["conta", "Minha conta", KeyRound]] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-[10px] font-bold tracking-widest uppercase transition-all ${
                  tab === id ? "btn-neon" : "text-ink-dim hover:bg-edge/40 hover:text-ink"
                }`}
              >
                <Icon size={12} />{label}
              </button>
            ))}
          </nav>

          {tab === "bots" && (
            <div className="space-y-4">
              {/* criar */}
              <div className="rounded-xl border border-edge bg-abyss/40 p-3">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Criar bot</p>
                <div className="flex gap-2">
                  <input
                    className={`${inputCls} flex-1`}
                    placeholder="nome do bot (ex: Moderador)"
                    value={botName}
                    maxLength={24}
                    onChange={(e) => setBotName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && createBot()}
                  />
                  <button onClick={createBot} disabled={busy || !botName.trim()} className="btn-neon shrink-0 rounded-xl px-3 font-display text-[10px] font-bold tracking-widest uppercase disabled:opacity-40">
                    <Plus size={12} className="mr-1 inline" />Criar
                  </button>
                </div>
              </div>

              {freshToken && (
                <div className="rounded-lg border border-neon-lime/40 bg-neon-lime/10 p-3">
                  <p className="font-body text-[10px] font-bold tracking-widest text-neon-lime uppercase">
                    token de {freshToken.bot} — copie agora, não será mostrado de novo
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{freshToken.token}</code>
                    <CopyBtn text={freshToken.token} />
                  </div>
                </div>
              )}

              {msg && <p className="font-body text-xs text-neon-cyan">{msg}</p>}

              {/* lista */}
              <div className="space-y-1.5">
                {bots === null && <p className="py-3 text-center font-body text-xs text-ink-dim/60">carregando…</p>}
                {bots?.length === 0 && <p className="py-3 text-center font-body text-xs text-ink-dim/60">você ainda não tem bots</p>}
                {bots?.map((b) => (
                  <div key={b.id} className="rounded-xl border border-edge bg-abyss/40 px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <Bot size={16} className="shrink-0 text-neon-purple" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-body text-sm font-semibold text-ink">{b.displayName}</p>
                        <p className="truncate font-body text-[10px] text-ink-dim">
                          {b.username} • {b.servers?.length ? b.servers.map((s: any) => s.name).join(", ") : "em nenhum servidor"}
                        </p>
                      </div>
                      <button onClick={() => regen(b.id)} disabled={busy} title="Regenerar token" className="rounded-lg p-1.5 text-ink-dim hover:text-neon-cyan"><RefreshCw size={13} /></button>
                      <button onClick={() => del(b.id)} disabled={busy} title="Excluir bot" className="rounded-lg p-1.5 text-ink-dim hover:text-neon-red"><Trash2 size={13} /></button>
                    </div>
                    {/* adicionar a servidor */}
                    <div className="mt-2 flex gap-2">
                      <select
                        value={addTo[b.id] ?? ""}
                        onChange={(e) => setAddTo((m) => ({ ...m, [b.id]: e.target.value }))}
                        className="neon-input min-w-0 flex-1 rounded-lg px-2 py-1.5 font-body text-xs text-ink"
                      >
                        <option value="">adicionar a servidor…</option>
                        {myServers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <button onClick={() => addBot(b.id)} disabled={busy || !addTo[b.id]} className="btn-ghost shrink-0 rounded-lg px-2.5 py-1 font-display text-[9px] font-bold tracking-widest uppercase disabled:opacity-40">add</button>
                    </div>
                    {/* remover de servidores */}
                    {(b.servers ?? []).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {b.servers.map((s: any) => (
                          <button
                            key={s.id}
                            onClick={() => removeBot(b.id, s.id)}
                            disabled={busy}
                            className="rounded-full border border-neon-red/30 px-2 py-0.5 font-body text-[10px] text-neon-red/80 hover:bg-neon-red/10"
                            title="remover do servidor"
                          >
                            {s.name} ✕
                          </button>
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
              <div className="rounded-xl border border-edge bg-abyss/40 p-4">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Autenticação</p>
                <p className="font-body text-xs leading-relaxed text-ink-dim">
                  Todas as rotas usam <code className="font-mono text-neon-cyan">Authorization: Bearer &lt;token&gt;</code>.
                  Token de <span className="text-ink">usuário</span> gerencia bots; token de <span className="text-neon-purple">bot</span> executa ações.
                </p>
              </div>

              <div className="rounded-xl border border-edge bg-abyss/40 p-4">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Gerenciamento de bots (token de usuário)</p>
                <div className="space-y-1.5">
                  {ENDPOINTS.map((e) => (
                    <div key={e.path} className="flex items-baseline gap-2 font-mono text-[11px]">
                      <span className={`w-14 shrink-0 font-bold ${e.method === "DELETE" ? "text-neon-red" : e.method === "POST" ? "text-neon-lime" : "text-neon-cyan"}`}>{e.method}</span>
                      <span className="shrink-0 text-ink">{e.path}</span>
                      <span className="font-body text-[11px] text-ink-dim">— {e.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-edge bg-abyss/40 p-4">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Ações do bot (POST /api/action)</p>
                <div className="space-y-1.5">
                  {BOT_ACTIONS.map((a) => (
                    <div key={a.name} className="font-mono text-[11px]">
                      <span className="text-neon-cyan">{a.name}</span>
                      <span className="text-ink-dim">{a.args}</span>
                      <span className="ml-2 font-body text-[11px] text-ink-dim">— {a.desc}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 font-body text-[11px] text-ink-dim">
                  Qualquer outra action retorna <code className="font-mono text-neon-red">403</code>. Bots precisam ser membros do servidor para postar.
                </p>
              </div>

              <div className="rounded-xl border border-edge bg-abyss/40 p-4">
                <p className="mb-2 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">Exemplo — bot manda mensagem</p>
                <pre className="overflow-x-auto rounded-lg bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-neon-lime/90">{`curl -X POST https://SEU-DOMINIO/api/action \\
  -H "Authorization: Bearer TOKEN_DO_BOT" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"sendMessage","args":["ID_DO_CANAL","Olá! Sou um bot 🤖"]}'`}</pre>
                <p className="mt-2 font-body text-[11px] text-ink-dim">
                  Leia o estado completo com <code className="font-mono text-neon-cyan">GET /api/state</code> para descobrir IDs de canais e servidores.
                  Doc completa em <code className="font-mono text-neon-cyan">BOT_API.md</code> no repositório.
                </p>
              </div>
            </div>
          )}

          {tab === "conta" && (
            <div className="space-y-3">
              {[
                ["E-mail", me.email || "—"],
                ["Usuário", me.username],
                ["ID público", publicId(me)],
                ["ID interno", me.id],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/40 px-3 py-2.5">
                  <span className="w-24 shrink-0 font-display text-[10px] font-bold tracking-widest text-ink-dim uppercase">{k}</span>
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">{v}</code>
                  <CopyBtn text={v} />
                </div>
              ))}
              {!me.isOwner && (
                <div className="rounded-xl border border-neon-amber/30 bg-neon-amber/5 p-3">
                  <p className="font-body text-[11px] leading-relaxed text-ink-dim">
                    Para virar <span className="text-neon-amber">owner</span>, cadastre seu e-mail na variável de ambiente{" "}
                    <code className="font-mono text-neon-cyan">OWNER_EMAILS</code> do servidor e registre uma conta nova com esse e-mail.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
