// frontend/src/services/api.js
// Wrapper de fetch: injeta Authorization, faz parse JSON, lança erros com code/message.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3005";

const TOKEN_KEY = "catastrofes_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error(`API indisponível em ${API_URL}. O backend está a correr?`);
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
    err.code = code;
    err.data = data;
    throw err;
  }

  return data;
}