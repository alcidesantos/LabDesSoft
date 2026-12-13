                        ┌──────────────────────────────┐
                        │        Frontend React        │
                        │  (REST + SSE + WebSocket)    │
                        └───────┬───────────┬──────────┘
                                │           │
                     REST/JSON  │           │  WebSocket (alertas, estado)
                                ▼           ▼
┌──────────────┐        ┌──────────────────────────┐        ┌────────────────┐
│ Cliente CLI  │──REST─▶│      Backend Node        │◀──SSE──│  Cidadão (web) │
│ independente │        │  API → Serviço → ORM     │        └────────────────┘
└──────────────┘        │  (Express + Prisma)      │
                        └───────┬───────────┬──────┘
                                │           │
                       ORM      │           │  Webhook (POST assinado)
                                ▼           ▼
                        ┌──────────────┐  ┌────────────────────┐
                        │  PostgreSQL  │  │ Sistemas externos  │
                        │  (Docker)    │  │ (bombeiros, INEM)  │
                        └──────────────┘  └────────────────────┘



backend/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── config/env.ts
│   ├── app.ts
│   ├── server.ts
│   ├── routes/            # camada API (Express)
│   │   ├── auth.routes.ts
│   │   ├── incidents.routes.ts
│   │   ├── resources.routes.ts
│   │   ├── alerts.routes.ts
│   │   ├── subscriptions.routes.ts
│   │   └── webhooks.routes.ts
│   ├── services/          # lógica de negócio (sem Express)
│   │   ├── auth.service.ts
│   │   ├── incident.service.ts
│   │   ├── resource.service.ts
│   │   ├── alert.service.ts
│   │   └── webhook.service.ts
│   ├── orm/               # acesso a dados via Prisma
│   │   └── prisma.ts
│   ├── middleware/
│   │   ├── auth.ts        # verifica JWT
│   │   ├── authorize.ts   # role + ownership
│   │   ├── validate.ts    # Zod
│   │   └── error.ts       # handler central
│   ├── realtime/
│   │   ├── ws.ts          # WebSockets
│   │   └── sse.ts         # SSE de alertas
│   ├── async/
│   │   └── worker.ts      # processa Job/WebhookDelivery (setInterval)
│   └── lib/
│       ├── jwt.ts
│       ├── hmac.ts
│       └── logger.ts
├── tests/
│   ├── auth.test.ts
│   ├── incidents.test.ts
│   ├── authorization.test.ts
│   ├── stride.test.ts
│   └── webhook.test.ts
├── openapi.yaml
├── asyncapi.yaml
├── .env.example
└── package.json



# Parar e remover o contentor antigo (mantém o volume, mas o mapeamento de porta muda)
docker compose down

# Subir com a nova configuração
docker compose up -d

# Confirmar a porta do host
docker compose ps
# deve mostrar 0.0.0.0:5435->5432/tcp

# No backend
cd backend
cp .env.example .env     # se ainda não tiveres .env, ou atualiza o DATABASE_URL para 5435
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run prisma:studio    # abre em http://localhost:5558