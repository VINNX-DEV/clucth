# Clutch Bot API — v1

Guia completo para criar e programar bots no Clutch. Qualquer linguagem que faça
requisições HTTP serve (Python, JavaScript, C#, Go, etc.).

---

## 1. O que é um bot?

Um bot é uma conta especial (`isBot`) que **não faz login pela tela** — ela age
via API usando um **token único**. O bot aparece como membro real dos servidores,
pode ter cargo próprio com permissões e mandar mensagens.

## 2. Passo a passo — criar seu primeiro bot

### Passo 1 — Crie o bot

No Clutch, abra **Configurações do servidor → aba Bots** (visível para quem tem
`manageServer`) ou o **Portal do Desenvolvedor → Bots**:

1. Digite o nome do bot (ex: `Moderador`)
2. Opcional: bio e avatar
3. Opcional: marque as **permissões** que o bot terá — elas viram um cargo
   `BOT-<nome>` criado automaticamente em cada servidor onde ele entrar
4. Clique em **Criar**

A tela mostra o **token** uma única vez. Guarde — se perder, regenere na lista.

### Passo 2 — Adicione o bot a um servidor

Na mesma aba Bots, em "Meus bots — adicionar", clique em **adicionar** no bot.
Ele entra como membro com o cargo de permissões configurado.

### Passo 3 — Autentique suas requisições

Toda chamada leva o header:

```
Authorization: Bearer <TOKEN_DO_BOT>
Content-Type: application/json
```

Base URL de produção:

```
https://clucth.onrender.com
```

### Passo 4 — Mande a primeira mensagem

```
POST /api/action
{ "name": "sendMessage", "args": ["<ID_DO_CANAL>", "Olá, mundo! 🤖"] }
```

Pronto — o bot postou no canal.

## 3. Endpoints REST

### Bots (sessão de usuário)

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/bots` | Cria bot. Body: `{ name, bio?, avatar?, permissions? }` → retorna `{ bot, token }` |
| `GET` | `/api/bots` | Lista seus bots + servidores onde estão |
| `POST` | `/api/bots/:id/token` | Regenera o token (o antigo morre) |
| `POST` | `/api/bots/:id/servers` | Adiciona a servidor. Body: `{ serverId }` |
| `DELETE` | `/api/bots/:id/servers/:serverId` | Remove do servidor |
| `DELETE` | `/api/bots/:id` | Exclui o bot permanentemente |

### Actions (token do bot)

`POST /api/action` — body `{ name, args }`. Autenticação pelo token do bot.

| Action | Args | Descrição |
|---|---|---|
| `sendMessage` | `[channelId, content, opts?]` | Envia mensagem. `opts`: `{ replyTo?, attachments?, id? }` |
| `editMessage` | `[messageId, content]` | Edita mensagem do próprio bot |
| `deleteMessage` | `[messageId]` | Apaga mensagem do próprio bot |
| `toggleReaction` | `[messageId, emoji]` | Reage com emoji |

**Bloqueado para bots** (retorna 403): tudo que não está na tabela — incluindo
`kickMember`, `banMember`, `createServer`, `deleteServer`, `updateServer`,
`createChannel`, `manageRoles` etc. **Exceção:** se o bot tiver cargo com
`administrator` no servidor, ele pode executar qualquer ação *naquele servidor*
(a autorização continua valendo — ele só age onde é membro e não banido).

Menções funcionam normal: `@usuario`, `@everyone` (se o cargo tiver
`mentionEveryone`), replies via `opts.replyTo`.

## 4. Exemplos de código

### JavaScript / Node (fetch nativo)

```js
const API = "https://clucth.onrender.com";
const TOKEN = "TOKEN_DO_BOT";
const CHANNEL_ID = "ID_DO_CANAL";

async function send(content) {
  const res = await fetch(`${API}/api/action`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify({ name: "sendMessage", args: [CHANNEL_ID, content] }),
  });
  return res.json(); // { ok: true } ou { ok: false, error: "..." }
}

await send("Bot online! ✅");
```

### Python (requests)

```python
import requests

API = "https://clucth.onrender.com"
TOKEN = "TOKEN_DO_BOT"
CHANNEL_ID = "ID_DO_CANAL"

def send(content):
    r = requests.post(
        f"{API}/api/action",
        headers={"Authorization": f"Bearer {TOKEN}"},
        json={"name": "sendMessage", "args": [CHANNEL_ID, content]},
    )
    return r.json()

send("Bot online! ✅")
```

### curl

```bash
curl -X POST https://clucth.onrender.com/api/action \
  -H "Authorization: Bearer TOKEN_DO_BOT" \
  -H "Content-Type: application/json" \
  -d '{"name":"sendMessage","args":["ID_DO_CANAL","Olá do curl!"]}'
```

## 5. Como descobrir IDs

- **Channel ID / Server ID / User ID**: abra as ferramentas do desenvolvedor
  do navegador ou consulte o estado — os IDs aparecem em `id` dos objetos
  (canais têm `id` tipo `xxxx-yyyy`, servidores idem).
- **Seu user ID**: Perfil → Portal do Desenvolvedor → Minha conta.

## 6. Erros comuns

| HTTP | Erro | Causa |
|---|---|---|
| 401 | `não autenticado` | Token errado/expirado — regere em Bots → token |
| 403 | `sem permissão para essa ação` | Bot não é membro do servidor ou ação não autorizada |
| 403 | `bots só podem enviar mensagens e reagir` | Ação fora do conjunto de bot sem cargo admin |
| 429 | `muitas ações` | Rate limit: 120 ações/min por conta |

## 7. Boas práticas

- **Nunca commite o token** em repositório público — use variáveis de ambiente.
- Mensagens longas: divida ou use `replyTo` para respostas em thread visual.
- Para bots que ficam online 24/7, prefira uma máquina sempre ligada ou
  serverless com cron — o Clutch não executa seu código, só recebe as chamadas.
- Reações são baratas e não poluem o chat — use para confirmações.
