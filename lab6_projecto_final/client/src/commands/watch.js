// client/src/commands/watch.js
// Liga-se ao WebSocket e imprime eventos em tempo real.
const WebSocket = require("ws");
const { wsUrl } = require("../config");

async function run() {
  console.log(`A ligar a ${wsUrl} ...`);

  await new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);

    ws.on("open", () => {
      console.log("Ligado. Eventos em tempo real (Ctrl+C para sair):");
    });

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const quando = msg.at || new Date().toISOString();
        console.log(`[${quando}] ${msg.event}: ${JSON.stringify(msg.payload ?? {})}`);
      } catch {
        console.log("[raw]", raw.toString());
      }
    });

    ws.on("error", (e) => {
      console.error(`Erro WebSocket: ${e.message}`);
      console.error("O servidor está a correr em", wsUrl, "?");
      reject(e);
    });

    ws.on("close", () => {
      console.log("Ligação WebSocket fechada.");
      resolve();
    });
  });
}

module.exports = { run };