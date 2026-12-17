# Gestão de Catástrofes — Aplicação Integrada

**LEI022 | Laboratório de Desenvolvimento de Software — Projeto Aplicado (2026/27)**

Aplicação Web para apoio à gestão da reação a catástrofes por uma entidade estatal de proteção civil. Permite registar ocorrências, alocar recursos, emitir alertas públicos e notificar sistemas externos, com autenticação, autorização por papel e ownership, e comunicação em tempo real.

---

## Autor
- **Nome:** Alcides Santos
- **Número:** 250000693

## 1. Problema e objetivos

Uma entidade estatal de proteção civil coordena a resposta a catástrofes (inundações, incêndios, tempestades, sismos) através de processos manuais (telefone, folhas de cálculo), o que provoca duplicação de registos, falta de rastreabilidade e atrasos na alocação de meios.

Esta aplicação resolve:

- **Registo e triagem de ocorrências** reportadas por cidadãos.
- **Alocação rastreável de recursos** (equipas, veículos, abrigos) a ocorrências.
- **Comunicação pública de alertas** em tempo real.
- **Notificação assíncrona** de sistemas externos (bombeiros, INEM) via webhooks.
- **Auditoria** das ações relevantes para responsabilização.

---

## 2. Tipos de utilizador e tarefas

| Papel | Descrição | Tarefas principais |
|---|---|---|
| **Cidadão** (`CITIZEN`) | Utilizador público | Reportar ocorrências; consultar as suas ocorrências; ver alertas ativos; subscrever/desubscrever regiões. |
| **Operador** (`OPERATOR`) | Funcionário da proteção civil | Triar ocorrências; alocar/libertar recursos; atualizar estado de ocorrências. |
| **Coordenador** (`COORDINATOR`) | Responsável de turno | Tudo do operador + criar/editar/remover alertas + atribuir e fechar ocorrências. |
| **Administrador** (`ADMIN`) | Gestão do sistema | Gerir utilizadores e papéis; gerir catálogo de recursos; gerir endpoints de webhook. |

---

## 3. Funcionalidades

- **Autenticação**: registo público (cria `CITIZEN`), login com JWT, `GET /auth/me`.
- **Ocorrências**: criar, listar (com filtros), ver, atualizar, atribuir a operador, fechar com notas de resolução. Cidadãos só veem/gerem as suas.
- **Recursos**: catálogo (CRUD por `ADMIN`), alocação e libertação (operador/coordenador) com regras de negócio (recurso disponível, ocorrência em `TRIAGED`/`IN_PROGRESS`, um recurso por ocorrência ativa).
- **Alertas**: criar/editar/remover (coordenador), listar ativos (todos), validação de janela temporal.
- **Subscrições**: cidadão subscreve regiões, lista e remove as suas.
- **Tempo real**:
  - **WebSocket** (`/ws`): push de `alert.created` e `incident.status_changed`.
  - **SSE** (`/events/alerts`): feed unidirecional de alertas.
- **Assíncrono**:
  - **Webhooks** (`/webhooks`): entrega de eventos a sistemas externos, assinada com HMAC-SHA256 (`X-Signature`), com retry e backoff.
- **Auditoria**: `AuditLog` regista criação de ocorrências, alocações, alertas, subscrições.

---

## 4. Arquitetura
```text
┌──────────────────┐ ┌─────────────────────┐ ┌──────────────────┐
│ Frontend React   │ │ Cliente CLI (Node)  │ │ Sistemas         │
│ (REST/SSE/WS)    │ │ (REST/WS/SSE)       │ │ externos         │
└────────┬─────────┘ └──────────┬──────────┘ └────────▲─────────┘
         │                      │                     │
         │ REST/JSON            │ REST/JSON           │ Webhook
         │ SSE                  │ WebSocket           │ (HMAC)
         │ WebSocket            │ SSE                 │
         ▼                      ▼                     │
┌────────────────────────────────────────────────┐    │
│ Backend Node.js                                │    │
│ Rotas (Express) → Serviços → ORM (Prisma)      │────┘
│ Auth JWT · Autorização por papel/ownership     │
│ Realtime (WS/SSE) · Worker de webhooks         │
└──────────────────────┬─────────────────────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ PostgreSQL      │
              │ (Docker :5436)  │
              └─────────────────┘
```
- **Camadas**: API (rotas) → Serviço (regras de negócio) → ORM (Prisma) → PostgreSQL.
- **Componentes**:
  - `backend/` — API REST, WebSocket, SSE, worker de webhooks.
  - `frontend/` — interface React (Vite) em `:5176`.
  - `client/` — CLI autónomo (Node) que consome REST + WebSocket + SSE.
  - `docker-compose.yml` — PostgreSQL (`:5436`) + AsyncAPI Studio (`:8004`).
  - `docs/` — evidências, OpenAPI, AsyncAPI.

### 4.1 Técnicas de comunicação

| Técnica | Uso | Onde |
|---|---|---|
| **REST/JSON** | Interface principal (CRUD, auth) | Todo o backend |
| **WebSocket** | Push de eventos em tempo real (alertas, ocorrências) | `/ws` |
| **SSE** | Feed unidirecional de alertas | `/events/alerts` |
| **Webhooks** | Notificação assíncrona a sistemas externos, com HMAC-SHA256 e retry | `/webhooks` |

A escolha justifica-se pelo domínio: a coordenação de catástrofes exige **push** em tempo real (WS), **feed** leve para leitura (SSE) e **integração com sistemas externos desacoplada do pedido HTTP** (webhooks).

Documentação dos canais em `backend/src/docs/asyncapi.yaml` (AsyncAPI 3.0).

---

## 5. Tecnologias e versões

| Camada | Tecnologia | Versão |
|---|---|---|
| Runtime | Node.js | 20.20.2 |
| Backend | Express | 4.21.1 |
| ORM | Prisma | 5.22.0 |
| Base de dados | PostgreSQL | 16 (Alpine) |
| Validação | Zod | 3.23.8 |
| Auth | jsonwebtoken | 9.0.2 |
| Hash de passwords | bcryptjs | 2.4.3 |
| WebSocket | ws | 8.23.2 |
| Rate limiting | express-rate-limit | 7.x |
| Testes | Jest + Supertest | 29.7.0 / 7.0.0 |
| Docs REST | swagger-ui-express + yaml | 5.x / 2.x |
| Frontend | React | 18.3.1 |
| Frontend | React Router | 6.28.0 |
| Frontend | Vite | 6.4.6 |
| CLI | Node.js puro + ws | — |

---

## 6. Pré-requisitos e instalação

### 6.1 Pré-requisitos

- **Docker Desktop** com integração WSL2 (para o PostgreSQL e o AsyncAPI Studio).
- **Node.js 20+** (recomendado 20 LTS).
- **npm 10+**.
- **WSL2** (Ubuntu) no Windows, ou Linux/macOS nativo.

### 6.2 Clonar e preparar

```bash
git clone <url-do-repositório>
cd lab6_projecto_final
```

### 6.3 Subir a infraestrutura (Postgres + AsyncAPI Studio)

```bash
docker compose up -d
docker compose ps
# esperado: catastrofes_db (healthy) e catastrofes_asyncapi
```

### 6.4 Backend

```bash
cd backend
npm install
cp .env.example .env
# (opcional) editar .env; os defaults funcionam

# Criar as tabelas na BD de desenvolvimento
npx prisma migrate dev --name init

# Criar a BD de teste (uma vez) e aplicar migrações
docker exec -it catastrofes_db createdb -U catastrofes catastrofes_test
DATABASE_URL="postgresql://catastrofes:catastrofes_dev@localhost:5436/catastrofes_test?schema=public" \
  npx prisma migrate deploy

# Carregar dados de demonstração
npm run db:seed

# Arrancar
npm run dev
```

O backend fica em `http://localhost:3005`, com:
- Swagger UI: `http://localhost:3005/api-docs`
- OpenAPI JSON: `http://localhost:3005/api-docs.json`
- AsyncAPI JSON: `http://localhost:3005/asyncapi.json`
- WebSocket: `ws://localhost:3005/ws`
- SSE: `http://localhost:3005/events/alerts`

### 6.5 AsyncAPI Studio

Já sobe com o `docker compose up -d`. Acede em `http://localhost:8004`.

### 6.6 Cliente CLI

```bash
cd client
npm install
cp .env.example .env
node src/index.js help

# (Opcional) tornar o comando `catastrofes` disponível globalmente:
npm link
# A partir daqui, em vez de `node src/index.js <cmd>`, pode usar-se:
#   catastrofes login coordenador.santarem@catastrofes.pt 'CoordDemo!2026'
#   catastrofes alerts
#   catastrofes watch
```

Sem `npm link`, os comandos correm-se sempre com `node src/index.js <cmd>`.

### 6.7 Frontend (React)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
# abre em http://localhost:5176
```

**Contas de demonstração** (visíveis na página de login, para copiar/colar):

| Papel | Email | Password |
|---|---|---|
| Cidadão (Santarém) | `cidadao.santarem@exemplo.pt` | `CidadaoDemo!2026` |
| Cidadão (Lisboa) | `cidadao.lisboa@exemplo.pt` | `CidadaoDemo!2026` |
| Operador (Santarém)	| `operador.santarem@catastrofes.pt` | `OperDemo!2026` |
| Coordenador (Santarém) | `coordenador.santarem@catastrofes.pt` | `CoordDemo!2026` |
| Administrador | `admin@catastrofes.pt` | `AdminDemo!2026` |

**Páginas:**

- `/login`, `/register` — autenticação.
- `/Dashboard` (contagem de ocorrências, alertas ativos, recursos).
- `/incidents` — listagem com filtros; `/incidents/:id` — detalhe com ações por papel.
- `/resources` — catálogo (admin) e alocação/libertação (operador/coordenador).
- `/alerts` — alertas ativos, CRUD (coordenador), feed em tempo real via SSE.
- `/subscriptions` — subscrições de regiões (cidadão).
- `/profile` — dados do utilizador e logout.


### 6.8 Variáveis de ambiente

Todas externalizadas em `.env` (nunca no repositório). O `.env.example` documenta cada uma. As principais:

| Variável | Onde | Descrição |
|---|---|---|
| `DATABASE_URL` | backend | Ligação ao PostgreSQL de desenvolvimento |
| `TEST_DATABASE_URL` | backend | Ligação ao PostgreSQL de teste |
| `PORT` | backend | Porta da API (default 3005) |
| `JWT_SECRET` | backend | Segredo de assinatura JWT (≥16 chars) |
| `JWT_EXPIRES_IN` | backend | Validade do token (ex.: `1h`) |
| `SEED_*_PASSWORD` | backend | Passwords dos utilizadores de demonstração |
| `WEBHOOK_SECRET` | backend | Segredo HMAC de demonstração |
| `API_URL` / `WS_URL` / `SSE_URL` | client | URLs da API/WS/SSE |

---

## 7. API — endpoints principais

Documentação completa em `http://localhost:3005/api-docs` (OpenAPI 3.0.3). Resumo:

**Auth**

| Método | Rota | Acesso |
|---|---|---|
| `POST` | `/auth/register` | Público (cria `CITIZEN`) |
| `POST` | `/auth/login` | Público (devolve `JWT`) |
| `GET` | `/auth/me` | Autenticado |

**Ocorrências**

| Método | Rota | Acesso |
|---|---|---|
| `GET` | `/incidents` | Autenticado (cidadão vê só as suas) |
| `POST` | `/incidents` | Autenticado |
| `GET` | `/incidents/:id` | Autenticado (ownership) |
| `PATCH` | `/incidents/:id` | Autenticado (ownership) |
| `POST` | `/incidents/:id/assign` | `COORDINATOR` |
| `POST` | `/incidents/:id/close` | `COORDINATOR` |

**Recursos**

| Método | Rota | Acesso |
|---|---|---|
| `GET` / `POST` | `/resources` | GET: autenticado; POST: `ADMIN` |
| `GET` / `PATCH` / `DELETE` | `/resources/:id` | GET: autenticado; PATCH/DELETE: `ADMIN` |
| `POST` | `/incidents/:id/resources` | `OPERATOR`/`COORDINATOR` |
| `DELETE` | `/incidents/:id/resources/:resourceId` | `OPERATOR`/`COORDINATOR` |

**Alertas e subscrições**

| Método | Rota | Acesso |
|---|---|---|
| `GET` | `/alerts` | Autenticado (ativos por omissão) |
| `POST` / `PATCH` / `DELETE` | `/alerts[/:id]` | `COORDINATOR` |
| `GET` / `POST` | `/subscriptions` | Autenticado (só as suas) |
| `DELETE` | `/subscriptions/:id` | Autenticado (ownership) |

**Webhooks**

| Método | Rota | Acesso |
|---|---|---|
| `GET` / `POST` | `/webhooks` | `ADMIN` |
| `DELETE` | `/webhooks/:id` | `ADMIN` |

**Tempo real**
| Canal | Endereço | Autenticação |
|---|---|---|
| WebSocket | `ws://localhost:3005/ws` | Nenhuma (feed público) |
| SSE | `http://localhost:3005/events/alerts` | Nenhuma (feed público) |
| Webhook | URL registada em `/webhooks` | HMAC-SHA256 em `X-Signature` |

**Exemplos de utilização**

```bash
# Login
curl -s -X POST http://localhost:3005/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"cidadao.santarem@exemplo.pt","password":"CidadaoDemo!2026"}'

# Criar ocorrência (com o token devolvido acima)
curl -s -X POST http://localhost:3005/incidents \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Inundação","description":"Descrição longa.","type":"FLOOD","latitude":39.23,"longitude":-8.68,"region":"Santarém"}'

# WebSocket
npx wscat -c ws://localhost:3005/ws

# SSE
curl -N http://localhost:3005/events/alerts
```

---

## 8. Modelo de dados

Entidades e relações em `backend/prisma/schema.prisma`:

| Entidade | Descrição | Relações principais |
|---|---|---|
| `User` | Utilizadores com papel (`CITIZEN`/`OPERATOR`/`COORDINATOR`/`ADMIN`) | 1-N ocorrências reportadas/atribuídas; 1-N alertas criados; 1-N subscrições |
| `Incident` | Ocorrência (tipo, severidade, estado, coordenadas) | N-1 `User` (reportedBy, assignedTo); 1-N `Resource`; 1-N `AllocationLog` |
| `Resource` | Equipa/veículo/abrigo | 0..1 `Incident` (currentIncident); 1-N `AllocationLog` |
| `Alert` | Alerta público com janela temporal | N-1 `User` (createdBy) |
| `AlertSubscription` | Subscrição de região por utilizador (unique `userId+region`) | N-1 `User` |
| `AllocationLog` | Histórico de alocações/libertações | N-1 `Incident`, `Resource`, `User` |
| `WebhookEndpoint` | Endpoint externo com segredo HMAC | 1-N `WebhookDelivery` |
| `WebhookDelivery` | Entrega pendente/entregue com retry | N-1 `WebhookEndpoint` |
| `Job` | Fila interna de trabalhos | — |
| `AuditLog` | Auditoria de ações | N-1 `User` |

Índices relevantes: `Incident(status, region)`, `Resource(status, region)`, `Alert(region, startsAt, endsAt)`, `WebhookDelivery(status, nextAttemptAt)`, `AuditLog(actorId, createdAt)`.

---

## 9. Autenticação, autorização e segurança

**Autenticação**
- **JWT** (HS256) assinado com `JWT_SECRET` (≥16 chars).
- Password hasheada com **bcrypt** (10 rounds).
- Token transportado em `Authorization: Bearer <token>`.
- O payload só contém `sub` (id) e `role`. Nunca dados sensíveis.

**Autorização**
- **Middleware** `authorize(...roles)`: verifica o papel do token.
- **Ownership**: verificado nos serviços (cidadão só vê/edita as suas ocorrências; cidadão só gere as suas subscrições).
- O backend nunca confia em `role`/`userId` vindos do corpo — só no token.
- **Defesa em profundidade**: a verificação de papel está no middleware e a de ownership no serviço (mesmo que uma rota se esqueça, o serviço recusa).

**Medidas de segurança (STRIDE)**

| Ameaça | Medida | Teste |
|---|---|---|
| **Spoofing** | JWT assinado, bcrypt | `tests/stride.test.js` |
| **Tampering** | Zod strict; `reportedById` do token, nunca do corpo | `tests/stride-incidents.test.js` |
| **Repudiation** | `AllocationLog` + `AuditLog` | `tests/stride-alerts.test.js` |
| **Information Disclosure** | Ownership; respostas sem passwordHash; segredo de webhook só devolvido na criação | `tests/stride-*.test.js` |
| **Denial of Service** | `express-rate-limit` em `/auth` (20/15min por IP) | manual (20×401 → 429) |
| **Elevation of Privilege** | `authorize()` por papel + verificação no serviço | `tests/stride-*.test.js` |
| **Webhook spoofing** | HMAC-SHA256 em `X-Signature`; recetor valida	| `tests/realtime.test.js` |

**Outras medidas**
- Validação de entrada com **Zod** em todas as rotas.
- Handler central de erros: não expõe stack em produção; não devolve `passwordHash`/tokens.
- Rate limiting em `/auth` (mitiga brute force e DoS).
- Segredos em `.env` (nunca no repositório); `.env.example` documenta.
- Webhook `secret` gerado com `crypto.randomBytes(32)`; só devolvido na criação.
- Comparação HMAC em tempo constante (`crypto.timingSafeEqual`).

---

## 10. Testes / Cliente independente

**Executar**
```bash
cd backend
npm test

# Sem npm link:
node src/index.js watch

# Com npm link (após `npm link` em client/):
catastrofes watch
```
- 9 suites, **53 testes**.
- Correm contra `catastrofes_test` (BD separada), graças a `tests/setup.js`.
- A BD de desenvolvimento fica **intacta**.

**Cobertura por suite**

| Suite | O que cobre |
|---|---|
| `auth.test.js` | Registo, login, `/me`, duplicados |
| `incidents.test.js` | CRUD, ownership, atribuição, fecho |
| `resources.test.js` | Catálogo (admin), alocação, libertação, regras |
| `alerts.test.js` | CRUD de alertas, janela temporal, subscrições |
| `stride.test.js` | Spoofing, Information Disclosure (auth) |
| `stride-incidents.test.js` | Tampering, Elevation of Privilege, Information Disclosure |
| `stride-resources.test.js` | Elevation of Privilege (recursos) |
| `stride-alerts.test.js` | Repudiation (AuditLog), Information Disclosure (subscrições) |
| `realtime.test.js` | SSE, webhook entregue com HMAC válida |

**Frontend**

O frontend foi validado manualmente através dos fluxos principais (login, dashboard, ocorrências, recursos, alertas, subscrições, perfil), com evidências em `docs/evidencias/frontend/`. Os testes automatizados do backend (53) cobrem a lógica de negócio, autorização e STRIDE; o frontend é uma camada de apresentação que consome a API.

**Evidências**
- `docs/evidencias/rate-limit.txt` — 20×401 → 429.

**Cliente independente**
```bash
cd client
node src/index.js login coordenador.santarem@catastrofes.pt 'CoordDemo!2026'
node src/index.js alerts
node src/index.js watch        # WebSocket
node src/index.js feed         # SSE
```
Documentação própria em `client/README.md`.

---

## 11. Estrutura do repositório
```text
lab6_projecto_final/
├── backend/                    # API + WebSocket + SSE + worker
│   ├── prisma/                 # schema + seed
│   ├── src/
│   │   ├── config/             # env.js
│   │   ├── lib/                # jwt, errors, hmac, asyncHandler
│   │   ├── middleware/         # auth, authorize, error, rateLimit
│   │   ├── orm/                # prisma.js
│   │   ├── routes/             # auth, incidents, resources, alerts, events, webhooks
│   │   ├── services/           # lógica de negócio
│   │   ├── realtime/           # hub, ws
│   │   ├── async/              # worker
│   │   ├── docs/               # openapi.yaml, asyncapi.yaml
│   │   ├── app.js
│   │   └── server.js
│   └── tests/                  # Jest + Supertest
├── frontend/                   # React + Vite (porta 5176)
│   ├── src/
│   │   ├── components/         # Layout, ProtectedRoute, badges, forms
│   │   ├── context/            # AuthContext
│   │   ├── hooks/              # useSse
│   │   ├── pages/              # Login, Register, Dashboard, Incidents, Resources, Alerts, Subscriptions, Profile
│   │   ├── services/           # api, auth, incidents, resources, alerts, subscriptions, users
│   │   └── styles/
│   ├── .env.example
│   └── package.json
├── client/                     # CLI autónomo
├── docs/                       # evidências, arquitetura
├── docker-compose.yml          # Postgres + AsyncAPI Studio
└── README.md
```

---

## 12. Declaração de utilização de ferramentas de IA

- **Ferramenta:** DeepSeek.
- **Finalidade:** Todo o projecto foi feito com o apoio da IA. No entanto, fui eu que dice o que era para fazer (qual o contexto e para quê), todas as decisões tecnicas são minhas, nada foi feito sem que eu entendesse o que estava a ser feito. Sem o usso da IA, este trabalho duraria semanas a ser realizado e nunca seria entregue em tempo útil para ser avaliado.  
- **Link para a conversa:** (`https://chat.deepseek.com/share/3y9g7m69mcxqqyi2bo`)

---

## 13. Limitações e trabalho futuro

- O frontend não tem testes automatizados de componentes (validado manualmente, com evidências); os testes automatizados focam-se no backend (lógica, autorização, STRIDE).
- SSE é público (feed de alertas); poderia ser protegido por token em query string.
- Webhooks sem assinatura de resposta (mTLS); HMAC é suficiente para o âmbito.
- Não há paginação nas listagens (adequado ao volume de demonstração).
- `Job` existe no modelo mas o worker atual usa `WebhookDelivery` diretamente; unificar é trabalho futuro.