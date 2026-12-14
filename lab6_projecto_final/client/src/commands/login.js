// client/src/commands/login.js
const { pedido } = require("../http");
const session = require("../session");

async function run(email, password) {
  if (!email || !password) {
    console.error("Uso: catastrofes login <email> <password>");
    process.exit(1);
  }
  const data = await pedido("POST", "/auth/login", { email, password }, { auth: false });
  session.guardar(data.token, data.user);
  console.log(`Sessão iniciada: ${data.user.name} (${data.user.role})`);
  console.log(`Token guardado em ${session.SESSION_PATH}`);
}

module.exports = { run };