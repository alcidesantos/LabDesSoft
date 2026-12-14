#!/usr/bin/env node
// client/src/index.js
const session = require("./session");

const comandos = {
  login: require("./commands/login").run,
  logout: async () => {
    session.apagar();
    console.log("Sessão terminada.");
  },
  alerts: require("./commands/alerts").run,
  "create-alert": require("./commands/createAlert").run,
  watch: require("./commands/watch").run,
  feed: require("./commands/feed").run,
};

const [, , comando, ...args] = process.argv;

if (!comando || comando === "help" || comando === "--help") {
  console.log(`Comandos disponíveis:
  login <email> <password>   Autentica e guarda o token
  logout                     Apaga o token guardado
  alerts                     Lista alertas ativos (REST)
  create-alert <json>        Cria alerta (REST; coordenador)
  watch                      Liga-se ao WebSocket e imprime eventos
  feed                       Liga-se ao SSE e imprime alertas

Exemplos:
  catastrofes login coordenador.santarem@catastrofes.pt CoordDemo!2026
  catastrofes alerts
  catastrofes watch
  catastrofes feed`);
  process.exit(0);
}

const fn = comandos[comando];
if (!fn) {
  console.error(`Comando desconhecido: ${comando}. Usa "catastrofes help".`);
  process.exit(1);
}

fn(...args).catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});