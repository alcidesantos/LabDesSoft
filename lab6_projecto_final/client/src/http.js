// client/src/http.js
// Wrapper de fetch com tratamento de erros uniforme e mensagens claras.
const { apiUrl } = require("./config");
const session = require("./session");

async function pedido(method, path, body, { auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const s = session.ler();
    if (!s) {
      throw new Error("Sem sessão. Faz login primeiro: catastrofes login <email> <password>");
    }
    headers.Authorization = `Bearer ${s.token}`;
  }

  let res;
  try {
    res = await fetch(`${apiUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error(`API indisponível em ${apiUrl}. O servidor está a correr? (${e.message})`);
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // resposta não-JSON
  }

  if (!res.ok) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    const code = data?.error?.code || "ERROR";
    const err = new Error(`${code}: ${msg}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

module.exports = { pedido };