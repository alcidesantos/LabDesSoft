import { useAsync } from './useAsync';
import { projectosApi } from '../api/projectos';

export function useProjectos() {
  const { data, loading, error, refetch } = useAsync(
    async (signal) => {
      const resposta = await projectosApi.listar({}, { signal });
      // A API agora devolve { page, limit, total, totalPages, items }
      return resposta.items || resposta;
    },
    []
  );

  return { data, loading, error, refetch };
}