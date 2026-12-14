// backend/src/lib/hmac.js
// Assinatura HMAC-SHA256 para webhooks. O recetor valida a assinatura para
// garantir que o pedido veio de nós (STRIDE Spoofing no lado do recetor).
const crypto = require("crypto");

function assinar(payload, secret) {
  return crypto
    .createHmac("sha256", secret)
    .update(JSON.stringify(payload))
    .digest("hex");
}

function verificar(payload, secret, assinatura) {
  const esperado = assinar(payload, secret);
  // Comparação em tempo constante para evitar timing attacks
  const a = Buffer.from(esperado, "hex");
  const b = Buffer.from(assinatura || "", "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = { assinar, verificar };