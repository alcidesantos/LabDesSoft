# Lab5 — Interface Web (React) e Integração com a API REST

Trabalho prático 5 da cadeira de Laboratório de Desenvolvimento de Software.
Esta versão evolui o projeto dos TP1–TP4, acrescentando **autenticação e autorização baseadas em JWT** (ponto 3.1 do enunciado), mantendo o domínio (tarefas, projetos, utilizadores) e o histórico de evolução.

## Autor
- **Nome:** Alcides Santos
- **Número:** 250000693

## Tecnologias e Versões
- **Backend:** Node.js v24, Express, Prisma ORM, PostgreSQL 16.
- **Autenticação:** `jsonwebtoken` (JWT stateless), `bcryptjs` (hashing de passwords).
- **Frontend:** React 19, Vite 8, React Router 7, React Hook Form, Zod, CSS Modules.
- **Testes:** Vitest, React Testing Library (29 testes).
- **Infraestrutura:** Docker, Docker Compose.

## Como arrancar o projecto (Ordem: BD → API → Frontend)

1. **Base de Dados e API:**
   Na pasta `lab5/backend`:
   ```bash
   docker compose up -d
   docker compose exec app npx prisma migrate deploy
   docker compose exec app node prisma/seed.js
   ```

2. **Frontend:**
   O frontend está incluído no mesmo docker-compose.yml do backend.
   ```bash
   docker compose up -d frontend
   ```
   Acede a `http://localhost:5175`.

## Portas e Endpoints
- **Frontend (React):** `http://localhost:5175`
- **API REST:** `http://localhost:3004`
- **Swagger UI:** `http://localhost:3004/api-docs`
- **Prisma Studio:** `http://localhost:5557`
- **AsyncAPI Studio:** `http://localhost:8003`
- **PostgreSQL:** `localhost:5435` (BD `lab5db`)

> **Nota:** o lab5 usa portas diferentes do lab4 (3004/5175/5557/8003/5435 vs 3003/5174/5556/8002/5434) e um volume próprio (`lab5_pgdata`), permitindo correr os dois labs em simultâneo. Aliás, seguindo a mesma forma de proceder dos labs anteriores.

## Credenciais de teste (seed)

| Email                   | Password      | Role    |
|-------------------------|---------------|---------|
| `ana@minhaempresa.pt`   | `password123` | `admin` |
| `bruno@minhaempresa.pt` | `password123` | `user`  |
|-------------------------|---------------|---------|

## Autenticação

### Mecanismo escolhido

**JWT stateless**. O token é emitido no login, assinado com `JWT_SECRET` (HS256), e enviado pelo cliente no header `Authorization: Bearer <token>`. Não há estado de sessão no servidor — a fronteira de confiança é o backend, que valida o token em cada pedido protegido.

### Decisões de implementação

- **Hashing:** `bcryptjs` (custo 10). Escolhido por ser JS puro (sem compilação nativa no `node:24-slim`), com API idêntica ao bcrypt. Cumpre o requisito de "hashing lento e resistente a ataques offline".
- **Expiração:** `1h` (`JWT_EXPIRES_IN=1h`). O exp está no payload do JWT.
- **Armazenamento no browser:** `localStorage` (`lab5_token` + `lab5_user`), enviado como `Authorization: Bearer`. Justificação: simplicidade e coerência com "stateless puro". **Limitação conhecida:** vulnerável a XSS (ver secção "Limitações").
- **Logout:** cliente-only. O frontend limpa `localStorage` e redireciona para `/login`. O token continua tecnicamente válido no servidor até expirar (1h). Esta é a interpretação de "mecanismo adequado de terminação/expiração" para um modelo stateless puro.
- **Roles:** `admin` e `user`.
- **Registo:** só por `admin`, via `POST /api/utilizadores` (protegido por `authMiddleware` + `roleMiddleware('admin')`). Não há `POST /api/auth/registo` público. Decisão adequada ao domínio (gestão interna de uma empresa).
- **Mensagens de login:** genéricas (`"Credenciais inválidas"`), tanto para email inexistente como para password errada, prevenindo enumeração de contas.

### Endpoints de autenticação

| Método	| Rota                       | Acesso      | Descrição                                       |
|--------|----------------------------|-------------|-------------------------------------------------|
| POST   | `/api/auth/login`          | público     | Devolve `{ token, user }` (`sem `passwordHash`) |
| GET    | `/api/auth/me`             | autenticado | Devolve o utilizador atual (sem `passwordHash`) |
| GET	   | `/api/utilizadores/opcoes` | autenticado | Lista leve `[{id, nome}]` para dropdowns        |
| GET    | `/api/utilizadores`        | admin       | Lista completa (sem `passwordHash)              |
| POST   | `/api/utilizadores`        | admin       | Cria utilizador (com `password` → `hash`)       |
| PUT    | `/api/utilizadores/:id`    | admin       | Atualiza (`password` opcional)                  |
| DELETE	| `/api/utilizadores/:id`	  | admin       | Elimina (bloqueia se tiver tarefas)             |
|--------|----------------------------|-------------|-------------------------------------------------|

### Confidencialidade

Todos os endpoints que devolvem utilizadores usam `select` explícito (`SELECT_PUBLICO`) que **nunca inclui** `passwordHash`. Os logs do servidor não expõem o hash.

## Descrição das Páginas e Componentes

A interface está dividida em três áreas principais (Tarefas, Projectos, Utilizadores), acessíveis pela barra de navegação superior. A área **Utilizadores** só é visível a `admin`.
- **Login:** formulário de email + password, mensagem genérica de erro, credenciais de teste visíveis.
- **Tarefas:** Listagem com filtros (pesquisa, estado, prioridade), criação, edição, detalhe e eliminação (com modal de confirmação).
- **Projectos:** Listagem, criação, edição, detalhe (mostra as tarefas associadas) e eliminação (bloqueada se existirem tarefas).
- **Utilizadores (só admin):** Listagem, criação, edição, detalhe (mostra as tarefas atribuídas) e eliminação.
**Componentes Reutilizáveis:**
- `DataState`: Gere os estados de carregamento, erro e lista vazia.
- `Field`: Campo de formulário acessível com label e mensagens de erro.
- `ConfirmDialog`: Modal acessível para confirmação de ações destrutivas.
- `Toast`: Notificações de sucesso/erro.
- `TarefaCard`, `ProjectoCard`, `UtilizadorCard`: Cartões para listagens.
- `ProtectedRoute`: protege rotas (autenticação + role opcional).
**Contextos:**
- `AuthContext`: gere `user`, `token`, `login`, `logout`; valida o token no arranque com `/api/auth/me`.
- `AppDataContext`: cache de projetos e utilizadores (lista leve) para dropdowns; depende do `AuthContext`.
- `ToastContext`: notificações.

## Validação e Gestão de Estado
- **Formulários:** Validados no cliente com (`zod`) e (`react-hook-form`) (feedback imediato). A validação do backend também é interpretada (erros 400 mapeados para os campos).
- **Estado:** (`AppDataContext`) faz cache de projetos e utilizadores para os dropdowns. (`ToastContext`) gere as notificações.
- **Erros:** Estados de rede (API desligada) mostram uma mensagem amigável com botão "Tentar novamente".

## Testes Automatizados
O frontend inclui 29 testes automatizados com Vitest.
Para correr:
   ```bash
   cd lab5/backend
   docker compose exec frontend npm test
   ```
**Cobertura:**
- `api/client.js`: Tratamento de 200, 404 e falhas de rede, `Bearer` presente/ausente, `401` limpa token, `204` devolve `null`.
- `schemas/`: validação de `tarefa`, `projecto`, `utilizador` (com password/role) e `login`.
- `contexts/AuthContext`: `login` guarda token+user, `logout` limpa, `useAuth` fora do provider lança erro.
- `pages/LoginPage`: renderização, validação de campos vazios, submissão com sucesso, mensagem genérica em erro.
- `pages/TarefaForPage`: validação, submissão com sucesso, pré-preenchimento em edição.

## Limitações Conhecidas
- **Sem refresh token:** o access token expira em 1h e não há renovação automática. Para renovação, seria necessário refresh token.

- **Logout não invalida o token no servidor:** o token continua válido até expirar. Para revogação imediata, seria necessária uma blacklist (em BD/Redis) ou refresh token.

- **Token em `localStorage`:** vulnerável a XSS. Para produção, considerar cookie `httpOnly` + `SameSite=Strict` (exigiria `credentials: true` no CORS e `credentials: 'include'` no `client.js`).

- **Autorização fina:** as regras de "user só vê/edita as suas tarefas" e "user não apaga projetos". O **registo** (utilizadores) está protegido por role.

- **Paginação no frontend:** a API suporta `page/limit`, mas a UI mostra a lista completa (filtrada no servidor).

- **Normalização do email:** garantida na aplicação (Zod `.toLowerCase()`), não por constraint na BD. Para garantir na BD, seria necessário `citext` (extensão Postgres) ou trigger.

## Declaração de Utilização de IA
- **Ferramenta:** DeepSeek.
- **Finalidade:** Apoio na evolução do backend para autenticação JWT (schema Prisma, migração `add_auth`, `auth.controller`, `auth.routes`, `auth.validator`, `middleware/auth`, `middleware/role`), confidencialidade (`SELECT_PUBLICO`, nunca devolver `passwordHash`), prevenção de enumeração (mensagens genéricas), e implementação do frontend (`AuthContext`, `LoginPage`, `ProtectedRoute`, `client.js` com Bearer, `Layout` com logout, `UtilizadorFormPage` com password/role, testes Vitest).
- **Validação:** Todo o código foi testado localmente via (`curl`) (API) e no browser (UI). Os 29 testes automatizados (Vitest) foram executados com sucesso.
- **Link para a conversa:** (`https://chat.deepseek.com/share/303v096bxrly6zs67z`)   !!!!!!!!!