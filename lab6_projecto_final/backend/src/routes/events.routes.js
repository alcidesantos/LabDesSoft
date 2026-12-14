// backend/src/routes/events.routes.js
// SSE: feed unidirecional de alertas para clientes leves (ex.: cidadão no browser).
const { Router } = require("express");
const { addSse } = require("../realtime/hub");

const eventsRouter = Router();

eventsRouter.get("/alerts", (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders?.();

  // Mensagem inicial (para o cliente saber que está ligado)
  res.write(`event: connected\n`);
  res.write(`data: ${JSON.stringify({ at: new Date().toISOString() })}\n\n`);

  // Heartbeat para evitar timeouts de proxies
  const heartbeat = setInterval(() => {
    res.write(`: heartbeat\n\n`);
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
  });

  addSse(res);
});

module.exports = { eventsRouter };