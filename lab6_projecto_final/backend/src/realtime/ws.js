// backend/src/realtime/ws.js
// Servidor WebSocket montado no mesmo servidor HTTP do Express.
const { WebSocketServer } = require("ws");
const { addWs } = require("./hub");

function attachWebSocketServer(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket) => {
    addWs(socket);
    socket.send(JSON.stringify({ event: "connected", payload: { ok: true }, at: new Date().toISOString() }));

    socket.on("message", (data) => {
      // Os clientes não enviam nada relevante; ignoramos (ou podemos responder a ping).
      try {
        const msg = JSON.parse(data.toString());
        if (msg.type === "ping") {
          socket.send(JSON.stringify({ event: "pong", at: new Date().toISOString() }));
        }
      } catch {
        // ignora mensagens inválidas
      }
    });
  });

  return wss;
}

module.exports = { attachWebSocketServer };