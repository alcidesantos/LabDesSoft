require('dotenv').config();

// Fail-fast: validar variáveis de ambiente obrigatórias no arranque
const variaveisObrigatorias = ['DATABASE_URL', 'JWT_SECRET'];
for (const nome of variaveisObrigatorias) {
  if (!process.env[nome]) {
    console.error(`[FATAL] A variável de ambiente ${nome} não está definida.`);
    process.exit(1);
  }
}

const express = require('express');
const swaggerUi = require('swagger-ui-express');
const yaml = require('yamljs');

const corsMiddleware = require('./src/middleware/cors');
const errorHandler = require('./src/middleware/errorHandler');
const notFound = require('./src/middleware/notFound');
const { apiLimiter } = require('./src/middleware/rateLimit');

const tarefasRouter = require('./src/routes/tarefas');
const projectosRouter = require('./src/routes/projectos');
const utilizadoresRouter = require('./src/routes/utilizadores');
const eventosRouter = require('./src/routes/eventos');
const authRouter = require('./src/routes/auth');

const app = express();
const port = 3000;

// --- Middlewares globais ---
app.use(corsMiddleware);
app.use(express.json({ limit: '10kb' })); // Limite de payload
app.use(apiLimiter); // Rate limit global
app.use(express.static('public'));

// --- Documentação ---
const swaggerDocument = yaml.load('./openapi.yaml');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// --- Rotas base ---
app.get('/', (req, res) => {
  res.send('API do Lab5 a funcionar');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// --- Rotas da API ---
app.use('/api/auth', authRouter);
app.use('/api/tarefas', tarefasRouter);
app.use('/api/projectos', projectosRouter);
app.use('/api/utilizadores', utilizadoresRouter);
app.use('/api/eventos', eventosRouter);

// --- 404 e erros (têm de ser os últimos) ---
app.use(notFound);
app.use(errorHandler);

// --- Arranque ---
app.listen(port, () => {
  console.log(`\n==========================================================================`);
  console.log(`API do Lab5 a correr (Prisma + Postgres):  http://localhost:3004`);
  console.log(`Endpoint SSE:                              http://localhost:3004/api/eventos`);
  console.log(`Swagger UI (OpenAPI):                      http://localhost:3004/api-docs`);
  console.log(`AsyncAPI Studio:                           http://localhost:8003`);
  console.log(`Prisma Studio (Base de Dados):             http://localhost:5557`);
  console.log(`---------------------------------------------------------------------------`);
  console.log(`Base de Dados (PostgreSQL):`);
  console.log(`   Host: localhost | Porta: 5435`);
  console.log(`   Base de Dados: lab5db | User: consultar .env | Pass: consultar .env`);
  console.log(`   String de conexão: consultar .env`);
  console.log(`===========================================================================\n`);
});