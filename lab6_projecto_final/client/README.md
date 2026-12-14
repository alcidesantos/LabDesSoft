# Cliente CLI — Gestão de Catástrofes

Programa cliente autónomo que consome a API do projeto. Demonstrifica:

- **REST/JSON** (`/auth/login`, `/alerts`).
- **WebSocket** (`/ws`) no comando `watch`.
- **SSE** (`/events/alerts`) no comando `feed`.

## Pré-requisitos

- Node.js 20+.
- Backend a correr (ver `../backend/README.md`).

## Instalação

```bash
cd client
npm install
cp .env.example .env   # ajustar API_URL/WS_URL/SSE_URL se necessário
```

## Utilização
```bash
# Autenticar (guarda token em ~/.catastrofes-cli.json)
node src/index.js login coordenador.santarem@catastrofes.pt CoordDemo!2026

# Listar alertas ativos
node src/index.js alerts

# Criar um alerta (coordenador)
node src/index.js create-alert '{"title":"Aviso","message":"Mensagem longa o suficiente.","level":"WARNING","region":"Santarém","startsAt":"2026-12-13T10:00:00Z","endsAt":"2026-12-13T12:00:00Z"}'

# Escutar eventos em tempo real via WebSocket
node src/index.js watch

# Escutar feed de alertas via SSE (noutro terminal)
node src/index.js feed
```

## Nota prática: 
`npm link` cria um symlink global. Se depois alterares o `package.json` do client ou mudares de pasta, o symlink pode ficar pendurado. Para remover: `npm unlink -g catastrofes`. Na demo, é mais seguro `usar node src/index.js` ... (funciona sempre, sem depender de estado global). O `npm link` é um "extra" de elegância, não uma necessidade.

## Tratamento de erros
- Se a API estiver em baixo, o CLI indica "API indisponível em <URL>".
- Se não houver sessão, o CLI indica "Sem sessão. Faz login primeiro".
- Erros HTTP mostram o `code` e `message` devolvidos pela API.

## Configuração
Variáveis em `.env`:
- `API_URL` — base da API REST (default `http://localhost:3005`).
- `WS_URL` — URL do WebSocket (default `ws://localhost:3005/ws`).
- `SSE_URL` — URL do SSE (default `http://localhost:3005/events/alerts`).

## Sessão
O token é guardado em `~/.catastrofes-cli.json`. Para terminar sessão:
```bash
node src/index.js logout
```