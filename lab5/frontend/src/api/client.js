// Cliente HTTP centralizado. Todas as chamadas à API passam por aqui.
// - Usa VITE_API_URL (configurado por ambiente)
// - Lê o token de localStorage e envia Authorization: Bearer <token>
// - Em 401, limpa o token e redireciona para /login
// - Trata erros de rede e HTTP de forma consistente
// - Lança sempre um ApiError com { status, code, message, details }
// - Nunca expõe stack traces ao utilizador

const BASE_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'lab5_token';

if (!BASE_URL) {
  console.error('VITE_API_URL não está definida. Verifica o .env');
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function limparToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message || 'Erro na comunicação com a API');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = { 'Content-Type': 'application/json' };

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const opcoes = { method, headers, signal };
  if (body !== undefined) {
    opcoes.body = JSON.stringify(body);
  }

  let resposta;
  try {
    resposta = await fetch(url, opcoes);
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro;
    throw new ApiError({
      status: 0,
      code: 'REDE',
      message: 'Não foi possível ligar à API. Verifica se o servidor está a correr.',
    });
  }

  // 204 No Content
  if (resposta.status === 204) return null;

  const contentType = resposta.headers.get('content-type') || '';
  const temJSON = contentType.includes('application/json');
  const payload = temJSON ? await resposta.json().catch(() => null) : null;

  // 401: token inválido/expirado → limpar token e redirecionar (exceto no próprio login)
  if (resposta.status === 401 && !path.startsWith('/auth/login')) {
    limparToken();
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  // 403: Acesso Negado
  if (resposta.status === 403) {
    // Se não estivermos já na página de acesso negado, redirecionar
    if (window.location.pathname !== '/acesso-negado') {
      window.location.href = '/acesso-negado';
    }
  }

  if (!resposta.ok) {
    throw new ApiError({
      status: resposta.status,
      code: payload?.code || 'ERRO_HTTP',
      message: payload?.error || `Erro HTTP ${resposta.status}`,
      details: payload?.details,
    });
  }

  return payload;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
  del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
};