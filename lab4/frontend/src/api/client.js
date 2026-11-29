// Cliente HTTP centralizado. Todas as chamadas à API passam por aqui.
// - Usa VITE_API_URL (configurado por ambiente)
// - Trata erros de rede e HTTP de forma consistente
// - Lança sempre um ApiError com { status, code, message, details }
// - Nunca expõe stack traces ao utilizador

const BASE_URL = import.meta.env.VITE_API_URL;

if (!BASE_URL) {
  // Falha cedo e clara se a variável não estiver definida
  console.error('VITE_API_URL não está definida. Verifica o .env.development');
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
  const opcoes = {
    method,
    headers: { 'Content-Type': 'application/json' },
    signal,
  };
  if (body !== undefined) {
    opcoes.body = JSON.stringify(body);
  }

  let resposta;
  try {
    resposta = await fetch(url, opcoes);
  } catch (erro) {
    // Falha de rede (API desligada, DNS, CORS, timeout)
    if (erro.name === 'AbortError') throw erro; // deixar o chamador tratar cancelamentos
    throw new ApiError({
      status: 0,
      code: 'REDE',
      message: 'Não foi possível ligar à API. Verifica se o servidor está a correr.',
    });
  }

  // 204 No Content (DELETE) — não há body para parsear
  if (resposta.status === 204) {
    return null;
  }

  const contentType = resposta.headers.get('content-type') || '';
  const temJSON = contentType.includes('application/json');
  const payload = temJSON ? await resposta.json().catch(() => null) : null;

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