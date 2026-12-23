# Clutch Bot API v1

API REST para bots do Clutch. Todo tráfego é JSON sobre HTTPS.

## Autenticação

Dois tipos de token (header `Authorization: Bearer <token>`):

- **Token de usuário** — vem do login (`POST /api/login`). Gerencia bots e usa todas as actions.
- **Token de bot** — criado via `POST /api/bots`. Bots só podem usar um conjunto restrito de actions.

## Gerenciamento de bots (token de usuário)

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/bots` | Cria um bot. Body: `{ "name": "MeuBot" }`. Retorna `{ bot, token }` — **o token só aparece aqui**. |
| `GET` | `/api/bots` | Lista os bots que você criou, com os servidores de cada um. |
| `POST` | `/api/bots/:id/token` | Revoga tokens antigos e gera um novo. |
| `POST` | `/api/bots/:id/servers` | Adiciona o bot a um servidor. Body: `{ "serverId": "..." }`. Você precisa ser membro do servidor (ou ter `manageServer`). |
| `DELETE` | `/api/bots/:id/servers/:serverId` | Remove o bot do servidor. |
| `DELETE` | `/api/bots/:id` | Exclui o bot permanentemente. |

## Adicionando o bot pela interface

Configurações do servidor → aba **Bots** (quem tem `manageServer`): criar bot, copiar token, adicionar/remover do servidor.

## Ações do bot (token de bot)

`POST /api/action` com `{ "name": "...", "args": [...] }`. Bots só podem:

| Action | Args | Descrição |
|---|---|---|
| `sendMessage` | `[channelId, content, opts?]` | Envia mensagem no canal (bot precisa ser membro do servidor). `opts`: `{ replyTo, attachments }`. |
| `toggleReaction` | `[messageId, emoji]` | Reage/remove reação em mensagem. |
| `editMessage` | `[messageId, content]` | Edita mensagem própria. |
| `deleteMessage` | `[messageId]` | Apaga mensagem própria. |

Qualquer outra action retorna `403`.

## Ler dados

`GET /api/state` com o token do bot retorna o estado completo (usuários sem senha, canais, mensagens, servidores). Use para descobrir `channelId`s e `serverId`s.

## Exemplo

```bash
# 1. criar bot
curl -X POST https://SEU-DOMINIO/api/bots \
  -H "Authorization: Bearer TOKEN_USUARIO" \
  -H "Content-Type: application/json" \
  -d '{"name":"BoasVindas"}'

# 2. adicionar ao servidor
curl -X POST https://SEU-DOMINIO/api/bots/BOT_ID/servers \
  -H "Authorization: Bearer TOKEN_USUARIO" \
  -H "Content-Type: application/json" \
  -d '{"serverId":"srv_..."}'

# 3. bot manda mensagem
curl -X POST https://SEU-DOMINIO/api/action \
  -H "Authorization: Bearer TOKEN_DO_BOT" \
  -H "Content-Type: application/json" \
  -d '{"name":"sendMessage","args":["canal_id","Olá! Eu sou um bot 🤖"]}'
```

## Rate limits

- `/api/action`: 120 ações/min por usuário/bot
- `POST /api/bots`: 10 criações/min por usuário
- Login/register têm limites próprios por IP
