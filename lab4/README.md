# Lab4 — Interface Web (React) e Integração com a API REST

Trabalho prático 4 da cadeira de Laboratório de Desenvolvimento de Software.
Esta versão adiciona uma interface Web em React (Vite) que consome a API REST (Node.js/Express/Prisma/PostgreSQL) construída nos laboratórios anteriores (foram feitos vários ajustes).

## Autor
- **Nome:** Alcides Sant0s
- **Número:** 250000693

## Tecnologias e Versões
- **Backend:** Node.js v24, Express, Prisma ORM, PostgreSQL 16.
- **Frontend:** React 19, Vite 8, React Router 7, React Hook Form, Zod, CSS Modules.
- **Testes:** Vitest, React Testing Library.
- **Infraestrutura:** Docker, Docker Compose.

## Como arrancar o projecto (Ordem: BD → API → Frontend)

1. **Base de Dados e API:**
   Na pasta `lab4/backend`:
   ```bash
   docker compose up -d
   docker compose exec app npx prisma migrate dev
   docker compose exec app node prisma/seed.js
   ```

2. **Frontend:**
   O frontend está incluído no mesmo docker-compose.yml do backend. Se não estiver a correr, executa:
   ```bash
   docker compose up -d frontend
   ```
   Acede a (`http://localhost:5174`).

## Portas e Endpoints
- **Frontend (React):** (`http://localhost:5174`)
- **API REST:** (`http://localhost:3003`)
- **Swagger UI:** (`http://localhost:3003/api-docs`)
- **Prisma Studio:** (`http://localhost:5556`)
- **AsyncAPI Studio:** (`http://localhost:8002`)

## Descrição das Páginas e Componentes
A interface está dividida em três áreas principais (Tarefas, Projectos, Utilizadores), acessíveis pela barra de navegação superior.
- **Tarefas:** Listagem com filtros (pesquisa, estado, prioridade), criação, edição, detalhe e eliminação (com modal de confirmação).
- **Projectos:** Listagem, criação, edição, detalhe (mostra as tarefas associadas) e eliminação (bloqueada se existirem tarefas).
- **Utilizadores:** Listagem, criação, edição, detalhe (mostra as tarefas atribuídas) e eliminação.
**Componentes Reutilizáveis:**
- (`DataState`): Gere os estados de carregamento, erro e lista vazia.
- (`Field`): Campo de formulário acessível com label e mensagens de erro.
- (`ConfirmDialog`): Modal acessível para confirmação de ações destrutivas.
- (`Toast`): Notificações de sucesso/erro.
- (`TarefaCard`), (`ProjectoCard`), (`UtilizadorCard`): Cartões para listagens.

## Validação e Gestão de Estado
- **Formulários:** Validados no cliente com (`zod`) e (`react-hook-form`) (feedback imediato). A validação do backend também é interpretada (erros 400 mapeados para os campos).
- **Estado:** (`AppDataContext`) faz cache de projetos e utilizadores para os dropdowns. (`ToastContext`) gere as notificações.
- **Erros:** Estados de rede (API desligada) mostram uma mensagem amigável com botão "Tentar novamente".

## Testes Automatizados
O frontend inclui 12 testes automatizados com Vitest.
Para correr:
   ```bash
   cd lab4/backend
   docker compose exec frontend npm test
   ```
**Cobertura:**
- (`api/client.js`): Tratamento de 200, 404 e falhas de rede.
- (`schemas/`): Validação correta dos schemas (`zod`).
- (`pages/TarefaForPage`): Renderização, validação de campos vazios e submissão com sucesso.

## Limitações Conhecidas
- O frontend não possui autenticação (previsto para o TP5).
- A paginação no frontend está preparada na API, mas a UI atual mostra a lista completa (filtrada no servidor).

## Declaração de Utilização de IA
- **Ferramenta:** DeepSeek.
- **Finalidade:** Apoio na refatoração do backend para padrões MVC ((`routes/`), (`controllers/`), (`validators/`)), configuração de CORS, implementação de validação com Zod e estruturação do frontend React com Vite, Context API e React Hook Form.
- **Validação:** Todo o código foi testado localmente via (`curl`) (API) e no browser (UI). Os testes automatizados (Vitest) foram executados com sucesso.
- **Link para a conversa:** (`https://chat.deepseek.com/share/303v096bxrly6zs67z`)