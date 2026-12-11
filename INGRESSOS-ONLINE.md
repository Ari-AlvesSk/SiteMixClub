# Mix Club — Ingressos online, portaria e financeiro

Guia rápido do que foi criado e do que falta configurar.

## O que falta você fazer (só isso)

1. **Colar o token do Mercado Pago** — Painel admin (`/admin`) → **Financeiro** → **Mercado Pago**.
   - Pegue em <https://www.mercadopago.com.br/developers/panel/app> → sua aplicação → **Credenciais de produção** → **Access Token** (começa com `APP_USR-`).
   - Clique em **Salvar** e depois em **Testar conexão**.
   - Para testar sem cobrar ninguém, use primeiro as credenciais de teste (`TEST-...`).
2. **Trocar a senha do admin** — no primeiro login com a senha antiga (`mix2024`) o painel obriga a trocar.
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

## Segurança aplicada

- Login do admin antes era um texto em base64 que qualquer pessoa conseguia forjar; agora é assinado (HMAC) e expira em 12 h.
- Senhas com hash `scrypt` (as antigas em texto puro são convertidas no próximo login); limite de tentativas de login.
- Perfis separados: **portaria** só valida ingressos; **admin** acessa tudo.
- Token do Mercado Pago e senha do e-mail nunca voltam para o navegador.

## Testes

`artifacts/api-server` foi testado ponta a ponta (51 verificações: compra, CPF/idade, webhook, valor divergente,
e-mail com QR, uso único, leituras simultâneas, estorno, financeiro, CSV, permissões) com banco temporário,
Mercado Pago simulado e servidor de e-mail falso. **Não foi testado com uma conta real do Mercado Pago** — faça
uma compra de teste com credenciais `TEST-` antes de abrir as vendas.
