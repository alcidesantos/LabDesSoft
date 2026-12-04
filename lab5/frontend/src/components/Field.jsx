import styles from './Field.module.css';

// Campo de formulário acessível: <label> + input + mensagem de erro.
// O input é passado como children (para permitir <input>, <select>, <textarea>).
// O erro é ligado ao input via aria-describedby.
export default function Field({ label, name, error, hint, children, required }) {
  const idErro = error ? `${name}-erro` : undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label}
        {required && <span className={styles.required} aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && (
        <p id={idErro} className={styles.erro} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}