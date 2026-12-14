// backend/src/async/worker.js
// Worker periódico que processa WebhookDelivery pendentes.
// Retry com backoff exponencial. Marca como FAILED ao fim de N tentativas.
const { prisma } = require("../orm/prisma");
const { assinar } = require("../lib/hmac");

const MAX_TENTATIVAS = 5;
const INTERVALO_MS = 5_000; // 5 segundos

let timer = null;

async function processarPendentes() {
  const agora = new Date();
  const pendentes = await prisma.webhookDelivery.findMany({
    where: { status: "PENDING", nextAttemptAt: { lte: agora } },
    include: { endpoint: true },
    take: 10,
  });

  for (const d of pendentes) {
    try {
      const assinatura = assinar(d.payload, d.endpoint.secret);
      const res = await fetch(d.endpoint.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Signature": assinatura,
          "X-Event": d.event,
        },
        body: JSON.stringify(d.payload),
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        await prisma.webhookDelivery.update({
          where: { id: d.id },
          data: { status: "DELIVERED", attempts: d.attempts + 1, lastError: null },
        });
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      const tentativas = d.attempts + 1;
      const falhou = tentativas >= MAX_TENTATIVAS;
      const proxima = new Date(Date.now() + Math.min(60_000, 1000 * 2 ** tentativas));
      await prisma.webhookDelivery.update({
        where: { id: d.id },
        data: {
          status: falhou ? "FAILED" : "PENDING",
          attempts: tentativas,
          lastError: String(err.message || err).slice(0, 500),
          nextAttemptAt: proxima,
        },
      });
    }
  }
}

function iniciarWorker() {
  if (timer) return;
  timer = setInterval(() => {
    processarPendentes().catch((e) => console.error("Worker webhook:", e));
  }, INTERVALO_MS);
  console.log("Worker de webhooks iniciado.");
}

function pararWorker() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = { iniciarWorker, pararWorker, processarPendentes };