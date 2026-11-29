import styles from './DataState.module.css';

// Componente que trata os 4 estados de um pedido: loading, error, empty, sucesso.
// Uso:
// <DataState loading={loading} error={error} empty={data?.length === 0} onRetry={refetch}>
//   {(data) => data.map(...)}
// </DataState>
export default function DataState({ loading, error, empty, onRetry, children, vazioMensagem }) {
  if (loading) {
    return (
      <div className={styles.estado} role="status" aria-live="polite">
        <div className={styles.spinner} aria-hidden="true" />
        <p>A carregar...</p>
      </div>
    );
  }

  if (error) {
    const ehRede = error.code === 'REDE';
    return (
      <div className={`${styles.estado} ${styles.erro}`} role="alert">
        <p>{ehRede ? 'Não foi possível ligar à API.' : error.message || 'Ocorreu um erro.'}</p>
        {onRetry && (
          <button type="button" className={styles.retry} onClick={onRetry}>
            Tentar novamente
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className={styles.estado} role="status">
        <p>{vazioMensagem || 'Não existem registos para mostrar.'}</p>
      </div>
    );
  }

  // Se children for função, chama com o resultado (data já foi consumido no wrapper)
  return typeof children === 'function' ? children() : children;
}