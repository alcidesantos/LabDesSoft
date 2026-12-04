import { api } from './client';

const RECURSO = '/utilizadores';

export const utilizadoresApi = {
  listar: (params = {}, opts) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.set(k, v);
    });
    const qs = query.toString();
    return api.get(`${RECURSO}${qs ? `?${qs}` : ''}`, opts);
  },
  obter: (id, opts) => api.get(`${RECURSO}/${id}`, opts),
  tarefas: (id, opts) => api.get(`${RECURSO}/${id}/tarefas`, opts),
  criar: (body, opts) => api.post(RECURSO, body, opts),
  atualizar: (id, body, opts) => api.put(`${RECURSO}/${id}`, body, opts),
  eliminar: (id, opts) => api.del(`${RECURSO}/${id}`, opts),
  opcoes: (opts) => api.get(`${RECURSO}/opcoes`, opts),
};