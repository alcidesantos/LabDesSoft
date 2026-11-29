import { useCallback, useEffect, useRef, useState } from 'react';

// Hook para gerir pedidos assíncronos.
// Devolve { data, loading, error, refetch }.
// Cancela o pedido anterior se o componente desmontar ou se o refetch for chamado antes de terminar.
export function useAsync(fn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const executar = useCallback(async () => {
    // Cancelar pedido anterior
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const resultado = await fn(controller.signal);
      if (!controller.signal.aborted) {
        setData(resultado);
      }
    } catch (e) {
      if (!controller.signal.aborted && e.name !== 'AbortError') {
        setError(e);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    executar();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [executar]);

  return { data, loading, error, refetch: executar };
}