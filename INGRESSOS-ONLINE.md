# Mix Club — Ingressos online, portaria e financeiro

Guia rápido do que foi criado e do que falta configurar.

## O que falta você fazer (só isso)

1. **Colar o token do Mercado Pago** — Painel admin (`/admin`) → **Financeiro** → **Mercado Pago**.
   - Pegue em <https://www.mercadopago.com.br/developers/panel/app> → sua aplicação → **Credenciais de produção** → **Access Token** (começa com `APP_USR-`).
   - Clique em **Salvar** e depois em **Testar conexão**.
   - Para testar sem cobrar ninguém, use primeiro as credenciais de teste (`TEST-...`).
2. **Proteger o acesso do admin** — no primeiro login o painel pede uma senha forte e a verificação em duas etapas (ver **Segurança**).
3. **(Recomendado) E-mail que envia os ingressos** — Financeiro → **E-mail dos ingressos** → **Brevo (API)**.
   O Render gratuito bloqueia SMTP (Gmail, Outlook etc. dão "Connection timeout"), por isso o envio é pela API HTTPS
   da Brevo (grátis até 300 e-mails/dia): crie a conta em brevo.com, confirme o remetente em *Senders* e cole a
   **chave de API** (`xkeysib-...`). Sem e-mail configurado o ingresso continua funcionando (aparece na tela depois
   do pagamento, com QR para baixar).
4. **Criar os usuários da portaria** — Painel → **Equipe** → Novo usuário (acesso "Portaria").

## Como funciona

| Etapa | Onde | O que acontece |
|---|---|---|
| Compra | `/ingressos` | Cliente escolhe o ingresso e informa nome, CPF, nascimento (18+) e e-mail. Paga com Pix ou cartão no Mercado Pago. |
| Confirmação | webhook `/api/webhooks/mercadopago` + `/ingresso/status` | O pagamento é sempre reconsultado na API do Mercado Pago (valor e moeda conferidos). Aprovado → ingresso liberado e e-mail enviado **uma única vez**. |
| E-mail | — | Nome, CPF, data de nascimento, identificação (`MIX-XXXXXX`), tipo do ingresso e QR Code (embutido + anexo). |
| Portaria | `/portaria` | Login da equipe → câmera lê o QR → **ENTRADA LIBERADA** (verde) ou **JÁ UTILIZADO** (vermelho, com horário e quem liberou). Também aceita busca por CPF/nome/código e leitor USB. Lanterna do celular quando o aparelho permite. |
| Financeiro | `/admin` → Financeiro | Faturamento bruto e líquido (após taxas do MP), vendas por dia, por tipo e forma de pagamento, extrato com dados do comprador, exportação para Excel (CSV), reenviar e-mail, consultar MP, cancelar ingresso, desfazer entrada. |

O QR Code contém um link `https://SEU-SITE/portaria?t=...` com um código secreto aleatório. Se o porteiro ler com a câmera
comum do celular, o link abre a portaria e valida na hora (pede login da equipe). A leitura é atômica: mesmo com dois
celulares lendo ao mesmo tempo, só uma entrada é liberada.

## Publicação (GitHub Pages + Render)

| Parte | Onde fica | Como atualiza |
|---|---|---|
| **Site** | GitHub Pages — <https://ari-alvessk.github.io/SiteMixClub/> | Automático: todo push no `main` que mexe no site roda o workflow `.github/workflows/site-github-pages.yml`. |
| **API** | Render — <https://sitemixclub-ofgk.onrender.com> | Automático pelo Render a cada push no `main` (configuração em `render.yaml`). |

Painel admin: <https://ari-alvessk.github.io/SiteMixClub/admin> · Portaria: <https://ari-alvessk.github.io/SiteMixClub/portaria>

### Configurar o Render (uma vez)

No serviço `sitemixclub` (ou crie um novo em **New → Blueprint** apontando para este repositório, que lê o `render.yaml`):

1. **Resume** o serviço (hoje ele está suspenso).
2. **Settings → Build & Deploy**
   - Branch: `main`
   - Build Command: `npx --yes pnpm@10.34.9 install --frozen-lockfile && npx --yes pnpm@10.34.9 --filter @workspace/api-server run build`
   - Start Command: `node --enable-source-maps artifacts/api-server/dist/index.mjs`
   - Health Check Path: `/api/healthz`
3. **Environment**
   - `MONGODB_URL` = endereço do MongoDB Atlas (**com a senha nova**, veja abaixo)
   - `SITE_URL` = `https://ari-alvessk.github.io/SiteMixClub`
   - `NODE_VERSION` = `24`
   - `SESSION_SECRET` = um texto aleatório longo (o Blueprint gera sozinho)
4. Opcionais (também dá para preencher no painel admin): `MP_ACCESS_TOKEN`, `BREVO_API_KEY`, `MAIL_FROM_EMAIL`.

### Trocar a senha do MongoDB (urgente)

O repositório é **público** e a senha do banco estava no arquivo `.replit` (e continua no histórico do Git).
No MongoDB Atlas → **Database Access** → usuário `sitemixdb` → **Edit** → nova senha. Depois atualize o
`MONGODB_URL` no Render. Em **Network Access**, libere o acesso do Render (ou `0.0.0.0/0`).

### Observações

- Fotos enviadas pelo painel agora ficam guardadas no banco (o disco do Render é apagado a cada deploy).
  Fotos antigas que estavam no disco do Render precisam ser enviadas de novo.
- O plano gratuito do Render “dorme” após alguns minutos sem uso; a primeira visita pode levar até ~1 minuto.
  O Mercado Pago repete o aviso de pagamento se o servidor estiver dormindo, e a página do ingresso também confere sozinha.
- Para usar um domínio próprio no futuro: GitHub → Settings → Pages → Custom domain, e troque `SITE_URL` no Render
  e o `BASE_PATH` no workflow para `/`.

## Segurança

### O que está ligado

| Proteção | Como funciona |
|---|---|
| **HTTPS** | Site e API só abrem com conexão segura (redirecionamento + HSTS). O site tem política de conteúdo (CSP): o navegador só executa scripts do próprio site e só envia dados para a nossa API. |
| **Atualizações** | `.github/dependabot.yml` abre pull requests semanais com versões novas (e na hora, se houver falha de segurança). `.github/workflows/seguranca.yml` confere tudo em cada mudança e toda segunda-feira. |
| **Ataques e robôs** | A Cloudflare do Render filtra DDoS na rede. Dentro da API há um firewall: bloqueia por 1 h o IP que faz varredura ou injeção, limita acessos por minuto, recusa dados grandes ou maliciosos e tem campo-isca contra robôs na compra. Só o nosso site pode chamar a API pelo navegador. |
| **Acesso do admin** | Senha forte (12+ caracteres) e **verificação em duas etapas obrigatória**. 5 códigos errados travam por 15 min. Sai sozinho após 30 min parado. Trocar a senha derruba os outros aparelhos. |
| **Segredos** | Token do Mercado Pago, chave da Brevo, senha SMTP e segredo das duas etapas ficam criptografados no banco (AES-256). A chave é a variável `SESSION_SECRET` do Render. |
| **Registro** | Painel → **Segurança** mostra a situação das proteções e quem fez o quê (180 dias). |

A **portaria** ficou de fora de propósito: mesmo login simples, sem segunda etapa, sem limite de leituras e
funcionando até se o IP da casa for bloqueado no resto do site.

### Primeiro acesso de cada admin depois desta versão

1. Entrar com usuário e senha. Se a senha for fraca, o painel pede uma nova.
2. Instalar o **Google Authenticator** no celular e ler o QR Code que aparece.
3. Guardar os **10 códigos de recuperação** fora do celular.

### Perdi o celular

1. Na tela do código, clicar em **usar código de recuperação**.
2. Sem os códigos: outro admin entra em **Equipe → Perdeu o celular**.
3. Sem outro admin: no Render, criar a variável `MFA_RESET` com `usuario:1` (ex.: `admin:1`) e salvar. Depois do
   reinício a segunda etapa é pedida do zero. Cada valor funciona uma vez; na próxima use `admin:2`.

### Cuidados com as variáveis do Render

- **Não troque o `SESSION_SECRET`** sem necessidade: todos saem do painel e os segredos precisam ser cadastrados de novo
  (token do Mercado Pago, Brevo e o aplicativo autenticador, via `MFA_RESET`).
- `ALLOWED_ORIGINS`: outros endereços que podem usar a API, separados por vírgula (ex.: um domínio próprio). O endereço
  de `SITE_URL` e o do painel já são aceitos.

### Firewall dedicado (opcional)

Um WAF completo da Cloudflare (regras prontas, desafio anti-robô) exige **domínio próprio**: com ele, basta colocar o
domínio na Cloudflare (plano grátis) na frente do site e da API.

## Testes

`artifacts/api-server` foi testado ponta a ponta (115 verificações: compra, CPF/idade, webhook, valor divergente,
e-mail com QR, uso único, leituras simultâneas, estorno, financeiro, CSV, permissões, duas etapas e ataques simulados) com banco temporário,
Mercado Pago simulado e servidor de e-mail falso. **Não foi testado com uma conta real do Mercado Pago** — faça
uma compra de teste com credenciais `TEST-` antes de abrir as vendas.
