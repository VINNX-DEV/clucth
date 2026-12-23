# CLUTCH — NOVIDADES v4.2

Roadmap dividido em 3 frentes. Status: 📋 planejado → 🚧 em andamento → ✅ entregue

---

## PARTE 1 — VISUAIS (melhorar o que já existe)

### Identidade / atmosfera
- [ ] **Temas de cores por servidor** — dono escolhe cor de acento do servidor (canais, sidebar e mensagens ganham a cor do clã)
- [ ] **Banner animado no perfil** — além de imagem/vídeo, presets de banner com gradiente animado +particles
- [ ] **Cursor customizado** — loja vende cursores neon (aplica no app todo)
- [ ] **Temas de fundo do chat** — estender os backgrounds existentes com versão "dia/noite" automática
- [ ] **Logo animada** — versão da logo com glow pulsante na tela de login e splash de boot

### Servidores e canais
- [ ] **Ícone do servidor animado** — boost nível 3+ ganha shimmer/efeito no ícone da rail
- [ ] **Separadores de categoria coloridos** — dono colore categorias de canais
- [ ] **Preview de canal ao passar o mouse** — tooltip com tópico + quem está dentro (voz)
- [ ] **Mensagens pinned com aba lateral** — pinned vira painel lateral estilo Discord em vez de só banner
- [ ] **Reações com contador animado** — reaction pills com micro-animação ao reagir

### Chat e mensagens
- [ ] **Edição de mensagem com diff visual** — mostra o que mudou
- [ ] **Mensagens agendadas** — agendar envio (premium/VIP)
- [ ] **Enquetes nativas** — enquetes em mensagem com votos em tempo real (substitui o sistema de eventos simples)
- [ ] **Formatação rica na barra** — botões de bold/italic/code/quote na caixa de mensagem
- [ ] **Spoiler** — `||texto||` esconde até clicar (estilo Discord)
- [ ] **Código com syntax highlight** — highlight para ```js/py/html etc.

### Perfil e social
- [ ] **Galeria de perfil** — até X imagens no perfil (VIP+)
- [ ] **Troféus/insígnias colecionáveis** — conquistas (primeiro boost, 100 msgs, etc.) exibidas no perfil
- [ ] **Cartão de visita compartilhável** — `/u/username` página pública de perfil
- [ ] **Efeitos de nome adicionais** — além do cromo: glitch, vaporwave, fogo (loja)
- [ ] **Molduras de banner** — molduras também no banner do perfil, não só avatar

### Loja e economia
- [ ] **Seção "Destaques"** na loja — item do dia com desconto
- [ ] **Battle pass de coins** — trilha semanal de recompensas por atividade
- [ ] **GIFs em destaque** — loja de gifs integrável nas mensagens

---

## PARTE 2 — BUGS: SALA DE VOZ, CHAT, EMOJIS, GIFTS

### Voz
- [ ] Reproduzir: entrar/sair de canal de voz no mobile e no PC — validar mini-barra e presença
- [ ] Eco/atraso: testar 2 pessoas em call — ajustar buffer/jitter do WebRTC
- [ ] Reconexão automática ao perder WS (hoje pode cair a call)
- [ ] Permissão de microfone negada → mensagem clara + botão "tentar de novo"
- [ ] Câmera/compartilhamento de tela no mobile (ocultar se não suportado)
- [ ] Push-to-talk como opção nas configurações de voz

### Chat
- [ ] Delay de envio — validar fix do merge otimista em todos os casos (reply, anexo, menção)
- [ ] Editar mensagem própria e de outros (com perm) — testar persistência
- [ ] Scroll: posição mantida ao chegar mensagem nova; botão "novas mensagens" flutuante
- [ ] Anexos: imagem, vídeo, áudio, arquivo grande — preview e download
- [ ] Digitar indicador (typing...) funcionando nos dois lados
- [ ] Menções: @user, @everyone, reply — highlight amarelo só pra quem foi marcado
- [ ] Não-lidas: bolinha branca vs vermelha (menção) por canal e por servidor

### Emojis
- [ ] Emoji custom do servidor: adicionar, usar `:nome:`, remover — permissões
- [ ] Picker de emoji estável no mobile (teclado não cobre a caixa)
- [ ] Reações com emoji custom funcionando no sync
- [ ] Emoji do cargo (nível 3+) aparecendo em todos os lugares: membros, msgs, preview, DM

### Gifts
- [ ] Enviar gift: aparece na lista do perfil do destinatário e anima na hora
- [ ] Gift não some após refresh/poll (validar persistência no Supabase)
- [ ] Lista de gifts recebidos no perfil com preview do item
- [ ] Notificação/discreto aviso quando alguém te presenteia

---

## PARTE 3 — AUDITORIA / O QUE PODE ESTAR FALHANDO

### Conta e autenticação
- [ ] Login/registro/logout em todos os fluxos (lembrar username, troca de conta)
- [ ] Reset de senha: link novo funciona? expirado mostra erro certo?
- [ ] Trocar senha logado (`changePassword`)
- [ ] Excluir conta (não-owner) remove do servidor corretamente
- [ ] Rate limits: register/login/reset não bloqueiam uso normal

### Permissões e moderação
- [ ] Cargo `administrator` libera tudo no servidor — e SÓ naquele servidor
- [ ] Bot com cargo admin executa actions; sem admin continua restrito
- [ ] kick/ban/unban respeitando hierarquia (não kicka dono nem superior)
- [ ] Cargos: criar/editar/deletar/atribuir — quem pode o quê
- [ ] Apagar canal/mensagem de outros só com `manageMessages`

### Servidores
- [ ] Criar/excluir/editar servidor, canais dos 5 tipos
- [ ] Convites: código custom, limite de usos, link `/s/CODE`, expirado
- [ ] Tag de clã única globalmente + clicável abre `/s/CODE`
- [ ] Boosts: limite VIP (2), animação, nível sobe com requisitos
- [ ] Transferir posse de servidor (falta implementar — prioridade)

### Economia
- [ ] Coins: resgate diário (+50, cooldown ~20h), bônus de sequência de login
- [ ] Comprar VIP 24h/3d/5d — tempo soma corretamente, VIP admin + coins combinam
- [ ] Comprar decorações — equipa/des-equipa no perfil
- [ ] Comprar template — cria servidor completo com cargos/canais
- [ ] Saldo nunca fica negativo; compra sem coins bloqueada

### Admin do site (dono)
- [ ] Painel owner: ver usuários, dar/remover flags (owner/dev/vip)
- [ ] Ajustar nível de servidor, impulse, coins de qualquer usuário
- [ ] Banir usuário do site inteiro e de servidores específicos
- [ ] Excluir qualquer servidor; transferir posse de qualquer servidor
- [ ] Tiers de VIP por nome: bronze, prata, ouro, platina, diamante, supremo

### Sync e estabilidade
- [ ] Poll de 4s não apaga mensagens otimistas nem causa flicker
- [ ] WS de voz reconecta; presença de voz aparece na sidebar/lobby
- [ ] Refresh da página mantém sessão, servidor ativo e canal
- [ ] Supabase: estado persiste após redeploy do Render
- [ ] Mobile: layout compacto utilizável em iOS e Android (botões, drawers, voz)

### Segurança (revisão)
- [ ] `/api/state` não vaza senha, token de sessão ou pendingResets
- [ ] `updateProfile`/`updateServer` com whitelist (sem escalada de privilégio)
- [ ] Tokens de bot e de reset não aparecem em respostas públicas
- [ ] Ações de admin verificam isOwner/isDev no servidor, não só na UI

---

## IDEIAS EXTRAS (brainstorm v4.2+)

- **Clutch FM** — rádio/lofi tocando em canais de voz com chat sincronizado
- **Verificação de conta** — badge de verificado para contas antigas/compras
- **Lives do clã** — servidor pode marcar "ao vivo" e aparece no perfil
- **Mini-jogos em canal** — quiz/enquete/gartic simplificado via mensagens
- **API pública de leitura** — GET de mensagens/canais pra bots externos
- **Temas sazonais** — natal, halloween, etc. com visual temporário na loja
- **Clutch Pass** — assinatura mensal com coins bônus e decorações exclusivas
