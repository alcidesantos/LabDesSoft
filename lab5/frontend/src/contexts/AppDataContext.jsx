import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { projectosApi } from '../api/projectos';
import { utilizadoresApi } from '../api/utilizadores';
import { useAuth } from './AuthContext';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [projectos, setProjectos] = useState([]);
  // `utilizadores` = lista leve (id, nome) para dropdowns — disponível a todos os autenticados
  const [utilizadores, setUtilizadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    if (!user) {
      setProjectos([]);
      setUtilizadores([]);
      setLoading(false);
      setErro(null);
      return;
    }
    setLoading(true);
    setErro(null);
    try {
      const [pResposta, u] = await Promise.all([
        projectosApi.listar(),
        utilizadoresApi.opcoes(),
      ]);
      const p = pResposta.items || pResposta;
      setProjectos(p);
      setUtilizadores(u);
    } catch (e) {
      setErro(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    carregar();
  }, [authLoading, carregar]);

  const refetchProjectos = useCallback(async () => {
    if (!user) return;
    try {
      const p = await projectosApi.listar();
      setProjectos(p);
    } catch (e) {
      setErro(e);
    }
  }, [user]);

  const refetchUtilizadores = useCallback(async () => {
    if (!user) return;
    try {
      const u = await utilizadoresApi.opcoes();
      setUtilizadores(u);
    } catch (e) {
      setErro(e);
    }
  }, [user]);

  const value = {
    projectos,
    utilizadores,
    loading,
    erro,
    refetch: carregar,
    refetchProjectos,
    refetchUtilizadores,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData deve ser usado dentro de AppDataProvider');
  return ctx;
}