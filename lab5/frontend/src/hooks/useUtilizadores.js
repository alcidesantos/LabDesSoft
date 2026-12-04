import { useAsync } from './useAsync';
import { utilizadoresApi } from '../api/utilizadores';

export function useUtilizadores(filtros = {}) {
  return useAsync(
    (signal) => utilizadoresApi.listar(filtros, { signal }),
    [JSON.stringify(filtros)]
  );
}