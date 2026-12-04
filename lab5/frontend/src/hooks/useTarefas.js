import { useAsync } from './useAsync';
import { tarefasApi } from '../api/tarefas';

export function useTarefas(filtros = {}) {
  return useAsync(
    (signal) => tarefasApi.listar(filtros, { signal }),
    [JSON.stringify(filtros)] // dependência estável para objetos
  );
}