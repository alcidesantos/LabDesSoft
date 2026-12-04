import { api } from './client';

const RECURSO = '/auth';

export const authApi = {
  login: (email, password) => api.post(`${RECURSO}/login`, { email, password }),
  me: (opts) => api.get(`${RECURSO}/me`, opts),
};