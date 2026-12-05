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

## Portas e Endpoints
- **Frontend (React):** `http://localhost:5175`
- **API REST:** `http://localhost:3004`
- **Swagger UI:** `http://localhost:3004/api-docs`
- **Prisma Studio:** `http://localhost:5557`
- **AsyncAPI Studio:** `http://localhost:8003`
- **PostgreSQL:** `localhost:5435` (BD `lab5db`)

> **Nota:** o lab5 usa portas diferentes do lab4 (3004/5175/5557/8003/5435 vs 3003/5174/5556/8002/5434) e um volume próprio (`lab5_pgdata`), permitindo correr os dois labs em simultâneo. Seguindo, aliás, a mesma forma de proceder dos labs anteriores.

## Credenciais de teste (seed)

| Email                   | Password      | Role    |
|-------------------------|---------------|---------|
| `ana@minhaempresa.pt`   | `password123` | `admin` |
| `bruno@minhaempresa.pt` | `password123` | `user`  |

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

### Fluxo de autenticação

1. **Submissão de credenciais** - `POST /api/auth/login` com `{ email, password }`. O loginSchema (Zod) valida sintaticamente e normaliza o email para minúsculas.
2. **Verificação** — o `auth.controller.login` procura o utilizador por email (`findUnique`). Se não existir **ou** se `bcrypt.compare(password, passwordHash)` falhar, devolve **a mesma** mensagem genérica (`401 Credenciais inválidas`), prevenindo enumeração.
3. **Emissão da credencial** - `jwt.sign({ sub, role }, JWT_SECRET, { expiresIn: '1h', algorithm: 'HS256' })`. O payload tem apenas claims mínimos (`sub` = id, `role`, e `iat/exp` automáticos). **Nunca** inclui password, hash ou email.
4. **Validação nos pedidos seguintes** - o `authMiddleware` lê `Authorization: Bearer <token>`, chama `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })` (valida assinatura + algoritmo + expiração) e popula `req.user = { id, role }`. Em caso de falha, `401` genérico.
5. **Autorização** - o `roleMiddleware(...roles)` verifica `req.user.role` e devolve `403` se não estiver na lista.
6. **Logout** - o frontend limpa `localStorage` (`lab5_token`, `lab5_user`) e redireciona para `/login`. O token expira no servidor ao fim de 1h (mecanismo de terminação por expiração).

### Boas práticas JWT

- **Assinatura:** HS256 com `JWT_SECRET` (64 hex chars). `jwt.verify` valida a assinatura em cada pedido.
- **Algoritmo permitido:** `algorithms: ['HS256']` explícito no `verify`. Rejeita `none` e algoritmos diferentes (evita "algorithm confusion").
- **Expiração:** `expiresIn: '1h'`; `exp` validado automaticamente pelo `jsonwebtoken`.
- **Claims mínimos:** apenas `sub` e `role` (mais `iat`/`exp` automáticos). **Sem** email, nome, password ou hash.
- **Base64URL != cifra:** o payload do JWT é apenas codificado, não cifrado. Por isso, nunca são colocados dados sensíveis. O que é confidencial (password hash) fica **só** na BD e nunca entra no token.
- **Sem refresh token:** não exigido pelo enunciado. O access token expira em 1h; o utilizador tem de fazer login novamente.

### Armazenamento no cliente e risco de XSS

- **Decisão:** o token é guardado em `localStorage` (`lab5_token`) e enviado em `Authorization: Bearer`. **Não** é guardado em cookies nem transportado em parâmetros de URL.
- **Justificação:** `localStorage` é simples, coerente com JWT stateless, e não é enviado automaticamente pelo browser (ao contrário dos cookies), o que reduz a superfície de CSRF.
- **Risco:** `localStorage` é acessível via JavaScript. Se houver uma vulnerabilidade XSS, um atacante pode ler o token. **Mitigações aplicadas:** (a) o React faz scape do HTML por omissão; (b) não é usado `dangerouslySetInnerHTML`; (c) CSP pode ser acrescentada em produção (fora do âmbito deste trabalho); (d) o token expira em 1h, limitando a janela de exploração.
- **Alternativa para produção:** cookie `httpOnly` + `Secure` + `SameSite=Strict`, com `credentials: true` no CORS e `credentials: 'include'` no `client.js`. Mais seguro contra XSS, mas exige proteção anti-CSRF (ex.: token CSRF ou `SameSite=Strict`). Fica documentado como evolução.
- **Nunca em URL:** os tokens nunca aparecem em query strings, `Referer`, logs de servidor ou histórico do browser. São sempre enviados no header `Authorization`.

### Logout e expiração

- **Logout no cliente:** remove `lab5_token` e `lab5_user` do `localStorage` e redireciona para `/login`.
- **Terminação no servidor:** o token deixa de ser aceite quando `exp` passa (1h). O enunciado **não exige** revogação avançada; a expiração é o mecanismo adequado para JWT stateless.
- **Limitação:** entre o logout e a expiração, o token continua tecnicamente válido se for reutilizado. Para revogação imediata, seria necessária uma blacklist (BD/Redis) ou refresh token.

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

### Confidencialidade

Todos os endpoints que devolvem utilizadores usam `select` explícito (`SELECT_PUBLICO`) que **nunca inclui** `passwordHash`. Os logs do servidor não expõem o hash.

## Autorização e Controlo de Acesso

### Papéis (RBAC)
O sistema define dois papéis (`role` no modelo `Utilizador`), atribuídos e controlados **exclusivamente pelo servidor** (nunca aceites a partir do body/URL do cliente):
- **`admin`**: Acesso total. Pode gerir utilizadores, projectos e todas as tarefas.
- **`user`**: Acesso restrito. Pode consultar projectos, mas só pode ver, criar, editar e eliminar as **suas próprias** tarefas.

### Operações Administrativas
As operações de gestão de utilizadores (`/api/utilizadores/*`) e de projectos (`POST/PUT/DELETE /api/projectos/*`) estão protegidas pelo `roleMiddleware('admin')`. Um pedido de um `user` a estes endpoints devolve **403 Forbidden**.

### Propriedade do Recurso (Ownership)
Aplicado ao recurso **Tarefas**:
- O backend filtra sempre as queries de listagem (`GET /api/tarefas`) pelo `id_utilizador = req.user.id` para um `user`. Um `user` nunca vê tarefas de outros, mesmo que envie `?id_utilizador=1` na query string.
- Nas operações de detalhe, edição e eliminação (`GET/PUT/DELETE /api/tarefas/:id`), o backend verifica se o `id_utilizador` da tarefa corresponde ao `req.user.id`. Se não corresponder (ou se a tarefa não existir), devolve **404 Not Found** (política de ocultação de existência).
- **Identidade Autoritativa:** No `POST /api/tarefas`, o backend **ignora** qualquer `id_utilizador` enviado pelo cliente se o utilizador for `user`, forçando o valor para `req.user.id`. No `PUT`, o `user` não pode alterar o `id_utilizador`. Apenas o `admin` pode atribuir tarefas a outros utilizadores.

### Semântica HTTP Aplicada
- **401 Unauthorized**: Token ausente, inválido ou expirado (não autenticado).
- **403 Forbidden**: Autenticado, mas sem o role necessário para a operação (ex.: `user` a tentar criar um projecto).
- **404 Not Found**: O recurso não existe **ou** existe mas não pertence ao utilizador autenticado (decisão de ocultar a existência de recursos privados, prevenindo enumeração de IDs).
- **409 Conflict**: Violação de regras de negócio (ex.: email duplicado, eliminar projecto com tarefas associadas).

## Proteção de APIs e Gestão de Segredos

### Separação de rotas
- **Públicas:** `POST /api/auth/login`, `GET /health`, `/api-docs`. 
- **Protegidas:** Todas as restantes exigem `Authorization: Bearer <token>`.

### Validação e Allowlist
- Todas as entradas são validadas com Zod (`validators/`).
- **Mass Assignment Prevention:** os controllers constroem explicitamente o objeto de dados (allowlist) em vez de passar `req.body` diretamente ao Prisma.

### Limites e CORS
- **Rate Limiting:** `/api/auth/login` tem limite de 10 pedidos / 15 min. A API global tem 100 pedidos / 15 min (`express-rate-limit`).
- **Limite de payload:** `express.json({ limit: '10kb' })` impede envio de payloads massivos.
- **CORS:** Restrito a `http://localhost:5175` (frontend).

### Segredos e Fail-fast
- `JWT_SECRET` e `DATABASE_URL` estão em `.env` (ignorado pelo Git).
- O `server.js` valida a presença destas variáveis no arranque e aborta (`process.exit(1)`) se faltarem.
- `.env.example` fornecido com placeholders.

### Logs
- O `errorHandler` devolve mensagens genéricas e nunca expõe stack traces ou queries SQL ao cliente. Passwords e tokens nunca são logados.

## Análise de Vulnerabilidades Web

A aplicação foi analisada relativamente a vulnerabilidades comuns (OWASP Top 10). Abaixo documentam-se duas situações de risco específicas, a sua causa raiz, a correção aplicada no código e o teste que comprova a mitigação.

### 1. Broken Access Control / IDOR (Insecure Direct Object Reference)

- **Causa raiz:** A ausência de verificação de propriedade (ownership) permitiria que um utilizador autenticado (ex: `user`) acedesse, editasse ou eliminasse recursos pertencentes a outro utilizador, bastando manipular o ID na rota (ex: `GET /api/tarefas/1` quando a tarefa 1 pertence a outro).
- **Componente afetado:** `controllers/tarefas.js` (operações `obter`, `atualizar`, `eliminar`) e ausência de filtro em `listar`.
- **Correção aplicada:** 
  - Implementação de um módulo de autorização (`src/autorizacao/tarefas.js`) que valida se o `req.user.id` corresponde ao `id_utilizador` da tarefa.
  - O `listar` filtra obrigatoriamente a query por `id_utilizador = req.user.id` para não-admins.
  - Se um `user` tentar aceder a uma tarefa alheia, o backend devolve **404 Not Found** (política de ocultação de existência para evitar enumeração de IDs), em vez de 403.
- **Teste de comprovação (local):**
  ```bash
  # Login como Bruno (user)
  TOKEN_USER=$(curl -s -X POST http://localhost:3004/api/auth/login -H "Content-Type: application/json" \
   -d '{"email":"bruno@minhaempresa.pt","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
  
  # Tentar aceder à tarefa 1 (que pertence à Ana)
  curl -s http://localhost:3004/api/tarefas/1 -H "Authorization: Bearer $TOKEN_USER"
  # Resultado esperado: {"error":"Tarefa não encontrada","code":"NAO_ENCONTRADO"} (HTTP 404)
  ```

### 2. Mass Assignment (Atribuição em Massa)

- **Causa raiz:** Passar o objeto `req.body` diretamente para o ORM (ex: `prisma.utilizador.create({ data: req.body })`) permitiria que um atacante injetasse campos privilegiados no JSON (ex: `role: "admin"` ou `id: 999`), elevando os seus privilégios ou corrompendo a base de dados.
- **Componente afetado:** `controllers/utilizadores.js` (criar/atualizar), `controllers/tarefas.js` e `controllers/projectos.js`.
- **Correção aplicada:**
  - Implementação de **allowlists explícitas** em todos os controllers. Em vez de passar `req.body`, é construído um objeto explícito apenas com os campos permitidos (ex: `const dados = { nome: req.body.nome, email: req.body.email, ... }`).
  - No caso das tarefas, o campo `id_utilizador` é forçado pelo servidor (`req.user.id`) para utilizadores comuns, ignorando qualquer tentativa de o manipular no body.
- **Teste de comprovação (local):**
```bash
# Login como Bruno (user)
TOKEN_USER=$(curl -s -X POST http://localhost:3004/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"bruno@minhaempresa.pt","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# Tentar criar uma tarefa passando um id_utilizador falso (apontando para a Ana) e um campo "isAdmin"
curl -s -X POST http://localhost:3004/api/tarefas -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_USER" \
  -d '{"titulo":"Tentativa de Hack","id_projecto":1,"id_utilizador":1,"isAdmin":true}'
  
# Resultado esperado: A tarefa é criada, mas o id_utilizador é forçado para o ID do Bruno (2), e o isAdmin é ignorado.
# Exemplo de resposta: {"id":3,"titulo":"Tentativa de Hack","id_projecto":1,"id_utilizador":2}
```

## Integração na Interface Web

A interface Web (React) foi adaptada para integrar o fluxo de autenticação e refletir o estado de segurança do utilizador. 

### 1. Fluxo de Sessão na UI
- **Login:** Página dedicada (`/login`) com formulário validado e mensagens de erro genéricas (evitando enumeração).
- **Logout:** Acção visível no cabeçalho (`Layout.jsx`), que limpa a sessão e redirecciona o utilizador para o ecrã de login.
- **Persistência:** O estado de autenticação (token e perfil) é persistido no `localStorage` e validado no arranque da aplicação através de um pedido ao endpoint `/api/auth/me`.

### 2. Comunicação Autenticada
- Todas as chamadas à API passam por um cliente HTTP centralizado (`src/api/client.js`).
- O cliente injecta automaticamente o cabeçalho `Authorization: Bearer <token>` em todos os pedidos se existir uma sessão ativa.

### 3. Reação a Estados de Segurança
- **Adaptação ao papel (Role-based UI):** O React lê o `role` do utilizador autenticado e oculta os elementos de interface não permitidos:
  - O menu "Utilizadores" e os botões de gestão de projetos (Novo/Editar/Eliminar) só são visíveis para `admin`.
  - O formulário de criação de tarefas oculta o campo de atribuição de utilizador para contas comuns (o servidor força a propriedade).
- **Tratamento de 401 (Não Autenticado):** Se o token expirar ou for inválido, o `client.js` interceta o erro 401, limpa a sessão local e redirecciona automaticamente para o `/login`.
- **Tratamento de 403 (Acesso Negado):** Se o utilizador autenticado tentar forçar um acesso não permitido (ex: escrever `/utilizadores` na barra de endereço sendo um `user`), o `client.js` intercepta o erro 403 e redirecciona para uma página dedicada de "Acesso Negado" (`/acesso-negado`), fornecendo feedback claro em vez de rebentar com a interface.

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
- **Formulários:** Validados no cliente com (`zod`) e (`react-hook-form`) (feedback imediato). A validação do backend também é interpretada (erros `400` mapeados para os campos).
- **Estado:** (`AppDataContext`) faz cache de projetos e utilizadores para os dropdowns. (`ToastContext`) gere as notificações.
- **Erros:** Estados de rede (API desligada) mostram uma mensagem amigável com botão "Tentar novamente".

## Testes Automatizados

O projeto inclui uma estratégia de testes em duas camadas: testes unitários/de componentes no frontend (Vitest) e testes de integração e segurança na API (script Bash com `curl`).

### 1. Testes de Frontend (Vitest)
O frontend inclui 33 testes automatizados com Vitest.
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

### 2. Testes de Integração e Segurança (API)
Para validar os requisitos mínimos de comportamento (registo, login, autenticação, RBAC, IDOR e Mass Assignment), o projeto inclui o script `testes.sh` na raiz do laboratório.

Este script efetua pedidos curl reais à API (garantindo que os containers estão a correr) e avalia as respostas HTTP (401, 403, 404, etc.) e o conteúdo do JSON.

Para correr os testes de integração (a partir da raiz `lab5/`):
   ```bash
   chmod +x testes.sh
   ./testes.sh
   ```

**Cenários testados** no `testes.sh`:
- Obtenção de tokens (admin e user).
- Login com credenciais inválidas (garantia de mensagem genérica).
- Acesso a rota protegida sem credencial (401).
- Utilizador comum a tentar acesso administrativo (403).
- IDOR: Utilizador A a tentar aceder a recurso do Utilizador B (404).
- Mass Assignment: Tentativa de injetar `id_utilizador` falso no corpo do pedido (garantia de que o backend força a identidade do token).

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