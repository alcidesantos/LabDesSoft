import { useToast } from '../contexts/ToastContext';
import styles from './Toast.module.css';

export default function ToastContainer() {
  const { toasts, remover } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className={styles.container} aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`${styles.toast} ${styles[t.tipo]}`}
          role={t.tipo === 'erro' ? 'alert' : 'status'}
        >
          <span className={styles.mensagem}>{t.mensagem}</span>
          <button
            type="button"
            className={styles.fechar}
            onClick={() => remover(t.id)}
            aria-label="Fechar notificação"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}