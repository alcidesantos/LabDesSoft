# Arquitetura — Gestão de Catástrofes

## Visão geral

```text
┌─────────────────────────────────────────────────────────┐
│ Clientes                                                │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────┐ │
│  │ Frontend     │ │ Cliente CLI  │ │ Sistemas externos│ │
│  │ React (5176) │ │ Node (cli/)  │ │ (bombeiros, INEM)│ │
│  └──────┬───────┘ └──────┬───────┘ └────────▲─────────┘ │
└─────────│────────────────│──────────────────│───────────┘
          │ REST/SSE/WS    │ REST/WS/SSE      │ Webhook (HMAC)
          ▼                ▼                  │
┌──────────────────────────────────────────────────────────┐
│ Backend (Node.js + Express)                              │
│                                                          │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ app.js — montagem de routers, CORS, JSON, erros      │ │
│ └──────────────────────┬───────────────────────────────┘ │
│                        │                                 │
│ ┌──────────────────────▼───────────────────────────────┐ │
│ │ routes/ — validação de entrada (Zod), auth, authorize│ │
│ └──────────────────────┬───────────────────────────────┘ │
│                        │                                 │
│ ┌──────────────────────▼───────────────────────────────┐ │
│ │ services/ — regras de negócio, ownership, auditoria  │ │
│ └──────────────────────┬───────────────────────────────┘ │
│                        │                                 │
│ ┌──────────────────────▼───────────────────────────────┐ │
│ │ orm/prisma.js — acesso a dados                       │ │
│ └──────────────────────┬───────────────────────────────┘ │
│                        │                                 │
│ ┌──────────────────────▼───────────────────────────────┐ │
│ │ realtime/ (hub, ws) — push WS/SSE                    │ │
│ │ async/worker — entrega de webhooks com retry         │ │
│ └──────────────────────┬───────────────────────────────┘ │
└────────────────────────│─────────────────────────────────┘
                         ▼
               ┌──────────────────┐
               │ PostgreSQL       │
               │ (Docker :5436)   │
               └──────────────────┘
```
**Princípios:**
- **A interface nunca acede à BD.** Só fala com a API.
- **A API é a fronteira.** Toda a validação, autorização e regras de negócio vivem no backend.
- **As rotas não têm lógica de negócio.** Validam e delegam nos serviços.
- **Os serviços não conhecem Express.** Recebem `actor` (do token) e dados; devolvem resultados ou lançam `AppError`.
- **Só os serviços tocam no Prisma.** As rotas nunca importam `prisma`.

## Percurso de um pedido HTTP

### Passo 1 — Cliente envia o pedido

```text
POST /incidents
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{"title":"Inundação","description":"...","type":"FLOOD","latitude":39.23,"longitude":-8.68,"region":"Santarém"}
```
O cliente pode ser o frontend React, o CLI, ou `curl`.

### Passo 2 — `app.js` (middleware global)

- `cors()` — aplica cabeçalhos CORS.
- `express.json({ limit: "1mb" })` — faz parse do body.
- O pedido entra no router montado em `/incidents`.

### Passo 3 — `routes/incidents.routes.js`

```js
incidentsRouter.use(authenticate);   // valida JWT
incidentsRouter.post("/", asyncHandler(async (req, res) => {
  const input = createIncidentSchema.parse(req.body); // Zod
  const incident = await criar(req.user, input);       // serviço
  res.status(201).json({ incident });
}));
```
- `authenticate` (`middleware/auth.js`) lê o `Authorization`, verifica a assinatura JWT com `JWT_SECRET`, extrai `{ sub, role }` e injeta `req.user = { id, role }`. Se falhar, devolve `401`.
- `createIncidentSchema.parse(req.body)` valida com Zod: campos obrigatórios, tipos, limites. Se falhar, lança `ZodError`, que o `errorHandler` traduz em `400`.
- `asyncHandler` envolve o handler para que rejeições cheguem ao `errorHandler` (sem `try/catch` repetido).

### Passo 4 — `services/incident.service.js`

```js
async function criar(actor, input) {
  const incident = await prisma.incident.create({
    data: {
      ...input,
      severity: input.severity ?? "MEDIUM",
      status: "REPORTED",
      reportedById: actor.id, // ← vem do token, NUNCA do corpo
    },
  });
  await registarAuditoria(actor.id, "incident.create", `Incident:${incident.id}`);
  return incident;
}
```
- **Ownership**: `reportedById` é forçado a `actor.id`. Se o cliente enviar `reportedById` no corpo, é **ignorado** (o schema Zod não o aceita; mesmo que aceitasse, o serviço sobrepõe). Isto mitiga STRIDE **Tampering**.
- **Regra de negócio**: `status` inicial é sempre `REPORTED`; `severity` por omissão `MEDIUM`.
- **Auditoria**: `AuditLog` regista a ação com `actorId` e `target` (mitiga STRIDE **Repudiation**).

### Passo 5 — `orm/prisma.js` → PostgreSQL

O Prisma gera SQL (`INSERT INTO "Incident" ...`) e executa-o no PostgreSQL (`localhost:5436`). Devolve a linha criada, que o serviço devolve à rota.

### Passo 6 — Resposta

```json
201 Created
{"incident":{"id":"...","status":"REPORTED","reportedById":"...",...}}
```
Nenhuma resposta inclui `passwordHash` ou tokens de outros utilizadores (mitiga STRIDE **Information Disclosure**).

### Passo 7 — Erros (se algo falhar)

Qualquer `AppError`, `ZodError` ou exceção inesperada chega ao `middleware/error.js`:
- `ZodError` → `400` com `details` (campos inválidos).
- `AppError` → o `status` e code definidos no serviço (ex.: `403 FORBIDDEN`, `409 CONFLICT`).
- Exceção inesperada → `500 INTERNAL_ERROR`, sem stack em produção.

## Decisões de arquitetura

| Decisão | Justificação |
|---|---|
| **JWT stateless** | simplifica o cliente CLI e o frontend; sem sessões no servidor. |
| **Ownership no serviço** | defesa em profundidade: mesmo que uma rota se esqueça de verificar, o serviço recusa. |
| **BD de teste separada** | `npm test` corre contra `catastrofes_test`, deixando a BD de desenvolvimento intacta. |
| **Webhooks com HMAC** | O receptor valida a origem (STRIDE Spoofing no lado do receptor). |
| **SSE público** |	Feed de alertas para leitura; não restringe leitura (é uma entidade estatal a comunicar com o público). As subscrições servem para notificação, não para restringir acesso. |
| **Zod strict** em `updateIncidentSchema` e `updateResourceSchema` | Rejeita campos desconhecidos (mitiga Tampering). |
| **Rate limiting** em `/auth` | Mitiga brute force e DoS (STRIDE Denial of Service). |
| `AuditLog` | Rastreabilidade (STRIDE Repudiation). |

## Onde está cada coisa

| Preocupação | Ficheiro |
|---|---|
| Configuração validada | `src/config/env.js` |
| Erros aplicacionais | `src/lib/errors.js` |
| JWT | `src/lib/jwt.js` |
| HMAC de webhooks | `src/lib/hmac.js` |
| Validação do token | `src/middleware/auth.js` |
| Autorização por papel | `src/middleware/authorize.js` |
| Erros centralizados | `src/middleware/error.js` |
| Rate limiting | `src/middleware/rateLimit.js` |
| Acesso a dados | `src/orm/prisma.js` |
| Lógica de negócio	| `src/services/*.service.js` |
| Rotas REST | `src/routes/*.routes.js` |
| Hub de eventos | `src/realtime/hub.js` |
| WebSocket	| `src/realtime/ws.js` |
| Worker de webhooks | `src/async/worker.js` |
| OpenAPI / AsyncAPI | `src/docs/openapi.yaml`, `src/docs/asyncapi.yaml` |
| Montagem da app | `src/app.js` |
| Arranque do servidor | `src/server.js` |