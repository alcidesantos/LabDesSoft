import { useAsync } from './useAsync';
import { projectosApi } from '../api/projectos';

export function useProjectos(filtros = {}) {
  return useAsync(
    (signal) => projectosApi.listar(filtros, { signal }),
    [JSON.stringify(filtros)]
  );
}