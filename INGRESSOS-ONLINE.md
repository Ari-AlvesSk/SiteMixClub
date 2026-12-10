# Mix Club — Ingressos online, portaria e financeiro

Guia rápido do que foi criado e do que falta configurar.

## O que falta você fazer (só isso)

1. **Colar o token do Mercado Pago** — Painel admin (`/admin`) → **Financeiro** → **Mercado Pago**.
   - Pegue em <https://www.mercadopago.com.br/developers/panel/app> → sua aplicação → **Credenciais de produção** → **Access Token** (começa com `APP_USR-`).
   - Clique em **Salvar** e depois em **Testar conexão**.
   - Para testar sem cobrar ninguém, use primeiro as credenciais de teste (`TEST-...`).
2. **Trocar a senha do admin** — no primeiro login com a senha antiga (`mix2024`) o painel obriga a trocar.
3. **(Recomendado) E-mail que envia os ingressos** — Financeiro → **E-mail dos ingressos**. Sem isso o ingresso
   continua funcionando (aparece na tela depois do pagamento, com QR para baixar), mas não chega por e-mail.
   Com Gmail: servidor `smtp.gmail.com`, porta 465, e uma **senha de app** do Google.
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

## Publicação

- **API (Render)**: publicar esta branch/merge normalmente. Variáveis já usadas: `MONGODB_URL`, `PORT`.
  Opcionais (podem ficar só no painel): `MP_ACCESS_TOKEN`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SITE_URL`,
  `PUBLIC_API_URL`, `SESSION_SECRET`.
- **Site (KingHost)**: gerar o build e enviar o conteúdo de `artifacts/boate-swing/dist/public/` (inclui o `.htaccess`
  que faz `/ingressos`, `/portaria` e `/admin` funcionarem). O site precisa estar em **HTTPS** para a câmera da portaria abrir.
- Publique a API **antes** do site novo.
- No painel → Financeiro → Mercado Pago → **Endereços**, confira a URL do site (usada no QR e no retorno do pagamento).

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
