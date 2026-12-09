# Video Intelligence API

API REST em Node.js e TypeScript que cadastra vídeos por URL e usa IA (Google Gemini) para gerar a **transcrição literal com marcação de tempo** e os **capítulos** (título, resumo e início) de cada vídeo. A geração roda em background, numa fila consumida por um worker separado da API.

## Features

- **Vídeos**: cadastro por URL, listagem e detalhe. O cadastro já agenda a transcrição e os capítulos em background.
- **Transcrições**: fala dividida em segmentos com `start_seconds`, no idioma original. Podem ser geradas, consultadas e removidas sob demanda.
- **Capítulos**: gerados a partir da transcrição, com posição, título, resumo e segundo inicial.
- **Processamento assíncrono**: fila no Redis (BullMQ) com 3 tentativas e espera exponencial entre elas, porque falhas da IA costumam ser passageiras.
- **Autenticação e autorização**: cadastro, login, refresh e logout com JWT, e papéis `USER` (leitura) e `ADMIN` (leitura e escrita).
- **Documentação interativa**: OpenAPI 3.1 gerado a partir dos schemas e servido com Scalar em `/api/docs`.

| Método | Rota | Acesso |
| --- | --- | --- |
| `POST` | `/api/v2/auth/sign-up` · `sign-in` · `refresh` · `sign-out` | público |
| `GET` | `/api/v2/videos` · `/api/v2/videos/:id` | autenticado |
| `POST` | `/api/v2/videos` | `ADMIN` |
| `GET` | `/api/v2/videos/:id/transcriptions` · `/api/v2/videos/:id/chapters` | autenticado |
| `POST` / `DELETE` | `/api/v2/videos/:id/transcriptions` · `/api/v2/videos/:id/chapters` | `ADMIN` |

## Stack

| Área | Tecnologias |
| --- | --- |
| Runtime e linguagem | Node.js 26 (executa TypeScript nativamente, sem build em dev), TypeScript 7 em modo `strict` |
| HTTP | Fastify 5, Zod 4 + `fastify-type-provider-zod` |
| Persistência | PostgreSQL 17 + Drizzle ORM/Kit, Redis 8 |
| Filas | BullMQ |
| IA | Mastra (agents e workflows) + AI SDK do Google (Gemini) |
| Segurança | `jsonwebtoken`, `bcrypt` |
| Documentação | `@fastify/swagger` + Scalar |
| Testes | `node:test` nativo (unitários, integração e e2e) |
| Qualidade | Biome, Husky, lint-staged, commitlint |
| DevOps | Docker multi-stage, Docker Compose, GitHub Actions, Render + Neon |

## IA

A IA fica na camada de infraestrutura, por trás de *ports*: os casos de uso dependem de contratos como `TranscriptionGenerator` e `ChaptersGenerator`, e não sabem que existe Mastra ou Gemini.

- **`transcriptionAgent`**: recebe o próprio vídeo como entrada multimodal e devolve a fala em segmentos, como saída estruturada validada com Zod.
- **`chaptersAgent`**: recebe os segmentos com tempos e devolve os capítulos.
- **Workflow `video-chapters`**: três steps encadeados com contratos tipados entre si, `ensure-transcription → generate-chapters → save-chapters`. O primeiro reaproveita a transcrição que já existir.
- O modelo é configurável (`GEMINI_MODEL`), e as falhas da IA viram uma resposta `502` padronizada.
- Os agents e o workflow são registrados num único ponto, [src/mastra.ts](src/mastra.ts).

O desenvolvimento também contou com IA: o [CLAUDE.md](CLAUDE.md) define o fluxo de trabalho do assistente, [.agents/skills/drizzle](.agents/skills/drizzle) traz instruções para migrations e o [.mcp.json](.mcp.json) expõe o `drizzle-kit` como servidor MCP.

## Arquitetura e organização de pastas

O código é dividido em **módulos verticais**, um por contexto, e cada módulo tem as mesmas camadas, inspiradas em Clean Architecture e DDD:

```
src/
├── app.ts            # monta a app Fastify (composition root HTTP)
├── server.ts         # sobe a API e trata o graceful shutdown
├── worker.ts         # processo que consome as filas
├── jobs.ts           # composition root dos workers
├── mastra.ts         # composition root da IA
├── env.ts            # variáveis de ambiente validadas com Zod
├── modules/
│   ├── videos/
│   ├── transcriptions/
│   ├── chapters/
│   └── users/
│       ├── domain/          # entidades e regras puras (User, Session, Role)
│       ├── application/     # use cases, DTOs, exceções e ports
│       ├── infrastructure/  # Drizzle, Redis, JWT, BullMQ, agents de IA
│       └── interfaces/      # rotas, handlers, hooks e schemas HTTP; workers
└── shared/           # erros, HTTP/Swagger, clients de banco e Redis, base da IA
test/
├── unit/  integration/  e2e/   # espelham a estrutura de src/
├── helpers/                    # app, auth, fixtures, mocks dos agents
└── setup/global-setup.ts
```

Convenções:

- Todo use case implementa `UseCase<Input, Output>` e só recebe e devolve **DTOs**. As entidades de domínio não saem da camada de aplicação.
- Cada rota tem um **handler** próprio, ligado a um único use case.
- Os repositórios são **interfaces** (`repository.ts`) com implementações concretas (`repository.drizzle.ts`, `*.redis.ts`).
- Os imports usam o alias `#/*`, definido em `package.json#imports` com a condição `development`: em dev aponta para `src/*.ts`, em produção para `dist/*.js`.

## Injeção de dependências

A injeção é **manual**, por construtor, sem container. Só os *composition roots* conhecem as implementações concretas:

- [src/app.ts](src/app.ts): `createDefaultRepositories` → `createHandlers` → `buildApp`
- [src/jobs.ts](src/jobs.ts): monta os workers
- [src/mastra.ts](src/mastra.ts): registra os agents e workflows

O `buildApp` aceita implementações parciais para substituir as padrão, o que permite usar fakes nos testes:

```ts
export async function buildApp(options: FastifyServerOptions = {}, repositories: Partial<AppRepositories> = {}) {
  const handlers = createHandlers({ ...createDefaultRepositories(videoProcessingQueue), ...repositories })
  // ...
}
```

## Persistência e documentação

- **PostgreSQL + Drizzle**: cada módulo declara suas tabelas em `infrastructure/storage/tables.ts`. As migrations são versionadas em [drizzle/](drizzle) e evoluem de forma incremental, com renomes e remoção de colunas feitos em etapas separadas.
- **Redis**: cache de vídeos (TTL de 1 dia), sessões de login e filas.
- **Validação**: todas as rotas validam a entrada e serializam a saída com Zod. Os erros seguem um formato único: `VALIDATION_ERROR` com `details` por campo, erros do Postgres traduzidos (por exemplo, registro duplicado) e `500` sem vazar detalhes.
- **OpenAPI**: gerado a partir dos próprios schemas Zod. Os componentes que nenhuma rota usa são removidos, e as rotas privadas recebem automaticamente o requisito `Bearer` e a resposta `403` documentada.

## Segurança e autenticação

- **Access token** JWT (HS256) de curta duração (15 min por padrão), com um `jti` ligado à sessão. O algoritmo é fixado na verificação, para que um token não possa escolher outro (como `none`).
- **Refresh token** opaco, válido por 7 dias por padrão, que é guardado só como hash.
- **Sessão no Redis** funcionando como allowlist, uma por usuário. Refresh, logout ou um novo login invalidam na hora os tokens anteriores, sem esperar o `exp`. As escritas que mexem em mais de uma chave rodam em **scripts Lua atômicos**, e por isso só uma de duas renovações simultâneas tem sucesso.
- **Senhas** com bcrypt. E-mail inexistente e senha errada devolvem o mesmo erro, para não revelar quais e-mails estão cadastrados.
- **Autorização por papel (RBAC)**: hooks `onRequest` num escopo encapsulado do Fastify (`AuthenticateHook` seguido de `authorizeHook`). A permissão exigida vem do método HTTP: métodos de leitura pedem `read` e qualquer outro pede `write`, de modo que um método novo nasce bloqueado.
- **Configuração validada no boot**: a app não sobe com env inválido (por exemplo, `JWT_SECRET` com menos de 32 caracteres).

## Testes

Os testes usam o runner nativo `node:test` e se dividem em três níveis:

- **Unitários**: domínio, use cases com fakes em memória, DTOs, hooks e tratamento de erros.
- **Integração**: rotas reais contra Postgres e Redis, e adapters de IA com o `generate` dos agents mockado (a normalização da resposta continua sendo exercitada).
- **E2E**: o fluxo completo, do cadastro do vídeo à fila, ao worker e à transcrição e capítulos salvos.

O global setup cria o banco de teste e aplica as migrations antes da suíte, e um guard impede que os testes rodem num banco que não seja de teste.

```bash
npm run test:unit         # não precisa de infraestrutura
npm run test:integration  # precisa de Postgres e Redis (npm run infra:up)
npm run test:e2e
npm run test:coverage
```

## Escalabilidade, deploy e DevOps

- **API e worker separados**: a API só enfileira, e o worker (`src/worker.ts`) roda as gerações com IA fora do ciclo das requisições, processando 2 vídeos por vez. Os dois usam a mesma imagem com comandos diferentes. Com `RUN_WORKERS_IN_API=true`, tudo roda num único serviço.
- **Graceful shutdown**: ao receber `SIGTERM`/`SIGINT`, o processo para de aceitar conexões, espera as requisições e os jobs em andamento e só então fecha o Postgres e o Redis.
- **Docker**: build multi-stage (`deps` → `build` → `runtime`), com apenas as dependências de produção e execução como usuário não-root. O [docker-compose.yml](docker-compose.yml) sobe Postgres e Redis (com AOF) para o desenvolvimento.
- **CI** ([ci.yml](.github/workflows/ci.yml)), em cada PR: lint, typecheck e build; `drizzle-kit check`, e o PR falha se o schema mudou sem migration gerada; testes unitários e de integração com Postgres e Redis como serviços.
- **Deploy** ([deploy.yml](.github/workflows/deploy.yml)), a cada push na `main`: aplica as migrations primeiro e depois dispara os deploy hooks da Render (API e, se existir, worker). Os deploys entram em fila e nunca são cancelados no meio. O pipeline está configurado, mas desligado até a variável `DEPLOY_ENABLED` ser `true`.
- **Qualidade local**: Biome para lint e formatação; Husky roda o lint-staged no pre-commit e o commitlint (Conventional Commits) no commit-msg.

## Como rodar

Pré-requisitos: Node.js 26 e Docker.

```bash
npm install
npm run env:setup     # copia .env.example para .env
# preencha GOOGLE_GENERATIVE_AI_API_KEY e JWT_SECRET no .env
npm run infra:up      # Postgres e Redis
npm run db:migrate
npm run dev           # API em http://localhost:3000
npm run dev:worker    # worker (em outro terminal)
```

A documentação fica em **http://localhost:3000/api/docs**.

### Variáveis de ambiente

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3000` | Porta da API |
| `DATABASE_URL` | — | Conexão com o PostgreSQL |
| `REDIS_URL` | `redis://localhost:6379` | Conexão com o Redis |
| `GOOGLE_GENERATIVE_AI_API_KEY` | — | Chave da API do Gemini |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Modelo usado (precisa aceitar vídeo) |
| `JWT_SECRET` | — | Segredo dos JWTs (mínimo de 32 caracteres) |
| `JWT_EXPIRES_IN` | `15m` | Validade do access token |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | `7` | Validade da sessão, em dias |
| `RUN_WORKERS_IN_API` | `false` | Consome as filas no próprio processo da API |

### Scripts

| Script | Descrição |
| --- | --- |
| `dev` / `dev:worker` | API e worker em modo watch, direto do TypeScript |
| `build` / `start` / `start:worker` | Compila para `dist/` e executa |
| `lint` / `format` / `typecheck` | Biome e checagem de tipos (src e test) |
| `test`, `test:unit`, `test:integration`, `test:e2e`, `test:coverage` | Suítes de teste |
| `db:generate` / `db:migrate` / `db:push` / `db:studio` | Drizzle Kit |
| `infra:up` / `infra:down` | Sobe e derruba o Postgres e o Redis |
