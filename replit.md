# Boate Mix

Site completo para a boate liberal "Mix Club" em Aparecida de Goiânia, com painel de administração para gerenciar publicações de eventos.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (porta 8080)
- `pnpm --filter @workspace/boate-swing run dev` — Frontend React/Vite
- `pnpm run typecheck` — typecheck completo em todos os pacotes
- `pnpm run build` — typecheck + build de todos os pacotes
- `pnpm --filter @workspace/api-spec run codegen` — regera hooks e schemas Zod do spec OpenAPI
- `pnpm --filter @workspace/db run push` — aplica mudanças de schema no DB (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter (routing), Tailwind CSS v4, shadcn/ui, framer-motion
- API: Express 5
- DB: MongoDB (mongoose) — `artifacts/api-server/src/lib/mongo.ts`
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (a partir do spec OpenAPI)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — schema do banco (admins, posts)
- `lib/api-spec/openapi.yaml` — contrato OpenAPI (source of truth para a API)
- `lib/api-client-react/src/generated/` — hooks React Query gerados (não editar)
- `lib/api-client-react/src/custom-fetch.ts` — fetch customizado com token do localStorage
- `artifacts/api-server/src/routes/` — rotas Express (auth.ts, posts.ts)
- `artifacts/boate-swing/src/components/sections/` — seções do site
- `artifacts/boate-swing/src/pages/AdminPanel.tsx` — painel admin
- `artifacts/boate-swing/src/index.css` — tema dark, fontes Google

## Architecture decisions

- Auth: token assinado com HMAC-SHA256 (12h), senhas com scrypt, perfis `admin` e `portaria` (`artifacts/api-server/src/lib/auth.ts`).
- Posts são públicos para leitura (`GET /api/posts`); criação/deleção exige token admin.
- custom-fetch.ts lê `adminToken` do localStorage e injeta `Authorization: Bearer` automaticamente em todas as mutations.
- Codegen: orval gera hooks e schemas Zod a partir do `openapi.yaml`. Após codegen, um script pós-processamento cria o `index.ts` do `api-zod`.
- Tema sempre dark — sem suporte a light mode. Fontes: Kaushan Script (headings) + Open Sans (corpo).

## Product

- Site público: Hero, Sobre a Casa, Programação semanal, Galeria de fotos, Tabela de preços, FAQ (Primeira Vez?), Festas (eventos do banco), Equipe, Contato com formulário e WhatsApp.
- Painel admin em `/admin`: login com credenciais, listagem de posts com opção de remover, formulário para publicar novos eventos (título, descrição, URL de imagem, data do evento).
- Primeiro acesso: usuário `admin` com a senha antiga; o painel obriga a trocar a senha no primeiro login.
- Ingressos online (Mercado Pago), portaria com QR Code e financeiro: ver `INGRESSOS-ONLINE.md`.

## User preferences

- Tema sempre dark, sem light mode
- Cores: fundo #1C1C1C escuro, dourado #CBA54E como primário
- Fontes: Kaushan Script (display/headings), Open Sans (corpo)
- Botões sem border-radius (cantos retos)
- Sem emojis no UI

## Gotchas

- Sempre ler um arquivo antes de sobrescrevê-lo com `write`
- Não rodar `pnpm dev` na raiz — usar workflows individuais
- Após codegen, verificar se `lib/api-zod/src/index.ts` foi gerado corretamente
- O `custom-fetch.ts` já injeta o token; não criar wrappers duplicados

## Pointers

- Ver skill `pnpm-workspace` para estrutura do workspace e detalhes dos pacotes
