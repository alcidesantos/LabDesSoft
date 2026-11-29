import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { projectosApi } from '../api/projectos';
import { utilizadoresApi } from '../api/utilizadores';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const [projectos, setProjectos] = useState([]);
  const [utilizadores, setUtilizadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const [p, u] = await Promise.all([
        projectosApi.listar(),
        utilizadoresApi.listar(),
      ]);
      setProjectos(p);
      setUtilizadores(u);
    } catch (e) {
      setErro(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const refetchProjectos = useCallback(async () => {
    try {
      const p = await projectosApi.listar();
      setProjectos(p);
    } catch (e) {
      setErro(e);
    }
  }, []);

  const refetchUtilizadores = useCallback(async () => {
    try {
      const u = await utilizadoresApi.listar();
      setUtilizadores(u);
    } catch (e) {
      setErro(e);
    }
  }, []);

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