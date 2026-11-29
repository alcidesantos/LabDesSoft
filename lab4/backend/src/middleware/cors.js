const cors = require('cors');

const origensPermitidas = [
  'http://localhost:5174', // frontend lab4 (Vite, port mapping)
  'http://localhost:5173', // fallback (porta interna do Vite, se acedida diretamente)
];

module.exports = cors({
  origin: (origin, callback) => {
    // Permitir pedidos sem Origin (curl, Postman, same-origin)
    if (!origin) return callback(null, true);
    if (origensPermitidas.includes(origin)) return callback(null, true);
    return callback(new Error(`Origem não permitida pelo CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,
});