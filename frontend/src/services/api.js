const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const BASE = import.meta.env.VITE_API_URL || 'https://computec-backend.onrender.com/api';


export class ApiError extends Error {
  constructor(mensagem, status, campos) {
    super(mensagem);
    this.status = status;
    this.campos = campos || {};
  }
}

async function request(caminho, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + caminho, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique se o back-end está rodando.', 0);
  }
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(dados.erro || 'Erro inesperado.', res.status, dados.campos);
  return dados;
}

export const api = {
  get: (caminho) => request(caminho),
  post: (caminho, body = {}) => request(caminho, { method: 'POST', body }),
  put: (caminho, body = {}) => request(caminho, { method: 'PUT', body }),
  patch: (caminho, body = {}) => request(caminho, { method: 'PATCH', body }),
};
