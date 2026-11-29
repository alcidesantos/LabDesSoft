import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

let proximoId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remover = useCallback((id) => {
    setToasts((atual) => atual.filter((t) => t.id !== id));
  }, []);

  const adicionar = useCallback(
    (tipo, mensagem, duracaoMs = 4000) => {
      const id = proximoId++;
      setToasts((atual) => [...atual, { id, tipo, mensagem }]);
      if (duracaoMs > 0) {
        setTimeout(() => remover(id), duracaoMs);
      }
      return id;
    },
    [remover]
  );

  const value = {
    toasts,
    sucesso: (msg) => adicionar('sucesso', msg),
    erro: (msg) => adicionar('erro', msg, 6000),
    info: (msg) => adicionar('info', msg),
    remover,
  };

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast deve ser usado dentro de ToastProvider');
  return ctx;
}