// backend/src/realtime/hub.js
// Hub central de eventos em tempo real (WebSockets + SSE).
// Serviços e rotas emitem aqui; o hub distribui pelos clientes ligados.

const wsClients = new Set(); // sockets WebSocket
const sseClients = new Set(); // respostas SSE (res objects)

function addWs(socket) {
  wsClients.add(socket);
  socket.on("close", () => wsClients.delete(socket));
}

function addSse(res) {
  sseClients.add(res);
  res.on("close", () => sseClients.delete(res));
}

function emit(event, payload) {
  const mensagem = JSON.stringify({ event, payload, at: new Date().toISOString() });

  // WebSocket
  for (const socket of wsClients) {
    if (socket.readyState === 1 /* OPEN */) {
      socket.send(mensagem);
    }
  }

  // SSE (só eventos de alerta vão para SSE; ocorrências são só WS)
  if (event.startsWith("alert.")) {
    for (const res of sseClients) {
      try {
        res.write(`event: ${event}\n`);
        res.write(`data: ${mensagem}\n\n`);
      } catch {
        sseClients.delete(res);
      }
    }
  }
}

function stats() {
  return { ws: wsClients.size, sse: sseClients.size };
}

module.exports = { addWs, addSse, emit, stats };