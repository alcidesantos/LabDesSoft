import { useEffect, useRef } from 'react';
import styles from './ConfirmDialog.module.css';

// Modal de confirmação acessível.
// - role="dialog" + aria-modal
// - Esc fecha
// - Foco vai para o botão "Cancelar" ao abrir (para evitar Enter acidental no "Confirmar")
// - Bloqueia o scroll do body enquanto aberto
export default function ConfirmDialog({
  open,
  titulo = 'Confirmar',
  mensagem,
  onConfirm,
  onCancel,
  loading = false,
  confirmarTexto = 'Eliminar',
  cancelarTexto = 'Cancelar',
}) {
  const cancelarRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const anterior = document.activeElement;
    cancelarRef.current?.focus();

    function onKeyDown(e) {
      if (e.key === 'Escape') onCancel?.();
    }
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      if (anterior && anterior.focus) anterior.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-dialog-titulo" className={styles.titulo}>{titulo}</h2>
        <p className={styles.mensagem}>{mensagem}</p>
        <div className={styles.acoes}>
          <button
            type="button"
            ref={cancelarRef}
            className={styles.cancelar}
            onClick={onCancel}
            disabled={loading}
          >
            {cancelarTexto}
          </button>
          <button
            type="button"
            className={styles.confirmar}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'A processar...' : confirmarTexto}
          </button>
        </div>
      </div>
    </div>
  );
}